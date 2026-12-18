/**
 * Headless macOS `.DS_Store` & Alias Builder (`scripts/ds-store.ts`)
 *
 * Generates a valid 10,244-byte `Bud1` `.DS_Store` binary file directly in memory
 * (including Apple `bplist00` dictionaries and a Carbon `Alias` v2 record pointing to
 * the DMG's `.background/background.png` image). This lets macOS DMG builds configure
 * Finder's window size, hidden toolbars, icon sizes, icon positions, and custom background
 * without ever opening Finder or running AppleScript — locally or in GitHub Actions CI.
 */

type BplistValue =
	| { kind: "bool"; value: boolean }
	| { kind: "int"; value: number }
	| { kind: "real"; value: number }
	| { kind: "string"; value: string }
	| { kind: "data"; value: Buffer };

/** Encodes a binary plist type/length prefix nibble (using extended integer length for >= 15 items/bytes). */
const encodeSizedHeader = (markerHighNibble: number, length: number): Buffer => {
	if (length < 15) {
		return Buffer.from([markerHighNibble | length]);
	}

	if (length < 256) {
		return Buffer.from([markerHighNibble | 0x0f, 0x10, length]);
	}

	const header = Buffer.alloc(4);
	header[0] = markerHighNibble | 0x0f;
	header[1] = 0x11;
	header.writeUInt16BE(length, 2);

	return header;
};

/** Encodes a single scalar value (`bool`, `int`, `real`, ASCII `string`, or `data`) in `bplist00` format. */
const encodeBplistScalar = (item: BplistValue): Buffer => {
	switch (item.kind) {
		case "bool":
			return Buffer.from([item.value ? 0x09 : 0x08]);
		case "int": {
			if (item.value >= 0 && item.value < 256) {
				return Buffer.from([0x10, item.value]);
			}

			const buf = Buffer.alloc(5);
			buf[0] = 0x12;
			buf.writeUInt32BE(item.value >>> 0, 1);

			return buf;
		}

		case "real": {
			const buf = Buffer.alloc(9);
			buf[0] = 0x23;
			buf.writeDoubleBE(item.value, 1);

			return buf;
		}

		case "string": {
			const bytes = Buffer.from(item.value, "ascii");

			return Buffer.concat([encodeSizedHeader(0x50, bytes.length), bytes]);
		}

		case "data":
			return Buffer.concat([encodeSizedHeader(0x40, item.value.length), item.value]);
	}
};

/** Encodes a flat key-value dictionary into a standalone Apple `bplist00` binary property list. */
const encodeBinaryPlist = (entries: Array<[string, BplistValue]>): Buffer => {
	const count = entries.length;
	const numObjects = 1 + count * 2;

	const dictHeader = encodeSizedHeader(0xd0, count);
	const keyRefs = Buffer.alloc(count);
	const valRefs = Buffer.alloc(count);

	for (let i = 0; i < count; i++) {
		keyRefs[i] = 1 + i;
		valRefs[i] = 1 + count + i;
	}

	const objectBuffers: Buffer[] = [Buffer.concat([dictHeader, keyRefs, valRefs])];

	for (const [key] of entries) {
		objectBuffers.push(encodeBplistScalar({ kind: "string", value: key }));
	}

	for (const [, value] of entries) {
		objectBuffers.push(encodeBplistScalar(value));
	}

	const magic = Buffer.from("bplist00", "ascii");
	const offsets: number[] = [];
	let cursor = magic.length;

	for (const obj of objectBuffers) {
		offsets.push(cursor);
		cursor += obj.length;
	}

	const offsetTableOffset = cursor;
	const offsetTable = Buffer.alloc(numObjects * 2);

	for (let i = 0; i < numObjects; i++) {
		offsetTable.writeUInt16BE(offsets[i] ?? 0, i * 2);
	}

	const trailer = Buffer.alloc(32, 0);
	trailer[6] = 2; // offsetIntSize = 2 bytes
	trailer[7] = 1; // objectRefSize = 1 byte
	trailer.writeBigUInt64BE(BigInt(numObjects), 8);
	trailer.writeBigUInt64BE(0n, 16); // topObject = 0
	trailer.writeBigUInt64BE(BigInt(offsetTableOffset), 24);

	return Buffer.concat([magic, ...objectBuffers, offsetTable, trailer]);
};

/** Encodes a JavaScript string as big-endian UTF-16 bytes (used by `.DS_Store` record keys and HFS+ tags). */
const encodeUtf16BE = (text: string): Buffer => {
	const buf = Buffer.alloc(text.length * 2);

	for (let i = 0; i < text.length; i++) {
		buf.writeUInt16BE(text.charCodeAt(i), i * 2);
	}

	return buf;
};

/** Builds a volume-relative macOS `Alias` v2 record resolving to `/<folderName>/<fileName>` on `/Volumes/<volumeName>`. */
const buildMacAliasV2 = (volumeName: string, folderName: string, fileName: string): Buffer => {
	const volBytes = Buffer.from(volumeName, "utf8").subarray(0, 27);
	const fileBytes = Buffer.from(fileName, "utf8").subarray(0, 63);

	const header = Buffer.alloc(150, 0);
	header.writeUInt16BE(2, 6); // Alias version 2
	header.writeUInt16BE(0, 8); // File alias (kind = 0)
	header[10] = volBytes.length;
	volBytes.copy(header, 11);

	header.writeUInt32BE(0, 38); // volume creation date
	header.write("H+", 42, "ascii"); // HFS+ signature
	header.writeUInt16BE(0, 44); // fixed disk
	header.writeUInt32BE(0xffffffff, 46); // parent CNID (resolve via path)
	header[50] = fileBytes.length;
	fileBytes.copy(header, 51);

	header.writeUInt32BE(0xffffffff, 114); // target CNID (resolve via path)
	header.writeInt16BE(-1, 130); // nlvlFrom
	header.writeInt16BE(-1, 132); // nlvlTo

	const tagChunks: Buffer[] = [];

	const pushTag = (tag: number, payload: Buffer) => {
		const tagHeader = Buffer.alloc(4);
		tagHeader.writeInt16BE(tag, 0);
		tagHeader.writeUInt16BE(payload.length, 2);
		tagChunks.push(tagHeader, payload);

		if (payload.length % 2 === 1) {
			tagChunks.push(Buffer.from([0]));
		}
	};

	pushTag(0, Buffer.from(folderName, "utf8"));

	const fileNameUtf16 = encodeUtf16BE(fileName);
	const fileTag14 = Buffer.alloc(2 + fileNameUtf16.length);
	fileTag14.writeUInt16BE(fileName.length, 0);
	fileNameUtf16.copy(fileTag14, 2);
	pushTag(14, fileTag14);

	const volNameUtf16 = encodeUtf16BE(volumeName);
	const volTag15 = Buffer.alloc(2 + volNameUtf16.length);
	volTag15.writeUInt16BE(volumeName.length, 0);
	volNameUtf16.copy(volTag15, 2);
	pushTag(15, volTag15);

	pushTag(18, Buffer.from(`/${folderName}/${fileName}`, "utf8"));
	pushTag(19, Buffer.from(`/Volumes/${volumeName}`, "utf8"));

	const endTag = Buffer.alloc(4);
	endTag.writeInt16BE(-1, 0);
	endTag.writeUInt16BE(0, 2);
	tagChunks.push(endTag);

	const record = Buffer.concat([header, ...tagChunks]);
	record.writeUInt16BE(record.length, 4);

	return record;
};

type DsStoreRecord =
	| { fileName: string; code: string; type: "blob"; data: Buffer }
	| { fileName: string; code: string; type: "long"; value: number };

/** Serializes a single `.DS_Store` B-tree record (`bwsp`, `icvp`, `vSrn`, or `Iloc`). */
const encodeDsStoreRecord = (record: DsStoreRecord): Buffer => {
	const nameUtf16 = encodeUtf16BE(record.fileName);
	const prefix = Buffer.alloc(4 + nameUtf16.length + 8);
	prefix.writeUInt32BE(record.fileName.length, 0);
	nameUtf16.copy(prefix, 4);
	prefix.write(record.code, 4 + nameUtf16.length, "ascii");
	prefix.write(record.type, 8 + nameUtf16.length, "ascii");

	if (record.type === "long") {
		const val = Buffer.alloc(4);
		val.writeUInt32BE(record.value >>> 0, 0);

		return Buffer.concat([prefix, val]);
	}

	const len = Buffer.alloc(4);
	len.writeUInt32BE(record.data.length, 0);

	return Buffer.concat([prefix, len, record.data]);
};

/** Encodes a 16-byte Finder `Iloc` icon position blob `{ x, y }` in container-window coordinates. */
const encodeIlocBlob = (x: number, y: number): Buffer => {
	const buf = Buffer.alloc(16, 0xff);
	buf.writeUInt32BE(x, 0);
	buf.writeUInt32BE(y, 4);
	buf.writeUInt16BE(0, 14);

	return buf;
};

/** Compares filenames in case-insensitive UTF-16 code-unit order as required by `.DS_Store` B-trees. */
const compareUtf16CaseInsensitive = (a: string, b: string): number => {
	const aLower = a.toLowerCase();
	const bLower = b.toLowerCase();
	const minLen = Math.min(aLower.length, bLower.length);

	for (let i = 0; i < minLen; i++) {
		const diff = aLower.charCodeAt(i) - bLower.charCodeAt(i);

		if (diff !== 0) {
			return diff;
		}
	}

	return aLower.length - bLower.length;
};

export type DmgLayoutOptions = {
	volumeName: string;
	backgroundFolder: string;
	backgroundFile: string;
	windowX: number;
	windowY: number;
	windowWidth: number;
	windowHeight: number;
	iconSize: number;
	textSize: number;
	items: Array<{ name: string; x: number; y: number }>;
};

/**
 * Builds a complete, ready-to-write `.DS_Store` buffer configuring Finder's DMG window bounds,
 * hidden chrome, background picture alias, icon size, and drag-to-Applications icon positions.
 */
export function buildDmgDsStore(options: DmgLayoutOptions): Buffer {
	const bwspPlist = encodeBinaryPlist([
		["ContainerShowSidebar", { kind: "bool", value: false }],
		["ShowPathbar", { kind: "bool", value: false }],
		["ShowSidebar", { kind: "bool", value: false }],
		["ShowStatusBar", { kind: "bool", value: false }],
		["ShowTabView", { kind: "bool", value: false }],
		["ShowToolbar", { kind: "bool", value: false }],
		[
			"WindowBounds",
			{
				kind: "string",
				value: `{{${options.windowX}, ${options.windowY}}, {${options.windowWidth}, ${options.windowHeight}}}`,
			},
		],
	]);

	const aliasRecord = buildMacAliasV2(options.volumeName, options.backgroundFolder, options.backgroundFile);

	const icvpPlist = encodeBinaryPlist([
		["arrangeBy", { kind: "string", value: "none" }],
		["backgroundColorBlue", { kind: "real", value: 1 }],
		["backgroundColorGreen", { kind: "real", value: 1 }],
		["backgroundColorRed", { kind: "real", value: 1 }],
		["backgroundImageAlias", { kind: "data", value: aliasRecord }],
		["backgroundType", { kind: "int", value: 2 }],
		["gridOffsetX", { kind: "real", value: 0 }],
		["gridOffsetY", { kind: "real", value: 0 }],
		["gridSpacing", { kind: "real", value: 100 }],
		["iconSize", { kind: "real", value: options.iconSize }],
		["labelOnBottom", { kind: "bool", value: true }],
		["scrollPositionX", { kind: "real", value: 0 }],
		["scrollPositionY", { kind: "real", value: 0 }],
		["showIconPreview", { kind: "bool", value: true }],
		["showItemInfo", { kind: "bool", value: false }],
		["textSize", { kind: "real", value: options.textSize }],
		["viewOptionsVersion", { kind: "int", value: 1 }],
	]);

	const records: DsStoreRecord[] = [
		{ fileName: ".", code: "bwsp", type: "blob", data: bwspPlist },
		{ fileName: ".", code: "icvp", type: "blob", data: icvpPlist },
		{ fileName: ".", code: "vSrn", type: "long", value: 1 },
		...options.items.map((item): DsStoreRecord => ({
			fileName: item.name,
			code: "Iloc",
			type: "blob",
			data: encodeIlocBlob(item.x, item.y),
		})),
	];

	records.sort((a, b) => {
		const nameCmp = compareUtf16CaseInsensitive(a.fileName, b.fileName);

		if (nameCmp !== 0) {
			return nameCmp;
		}

		if (a.code < b.code) return -1;

		if (a.code > b.code) return 1;

		return 0;
	});

	const encodedRecords = Buffer.concat(records.map(encodeDsStoreRecord));

	if (8 + encodedRecords.length > 4096) {
		throw new Error(`DS_Store leaf node overflow (${8 + encodedRecords.length} > 4096)`);
	}

	const file = Buffer.alloc(10244, 0);
	const base = 4;

	file.writeUInt32BE(1, 0);
	file.write("Bud1", base, "ascii");
	file.writeUInt32BE(0x2000, base + 4);
	file.writeUInt32BE(0x0800, base + 8);
	file.writeUInt32BE(0x2000, base + 12);
	file.writeUInt32BE(0x100c, base + 16);

	const dsdbOffset = base + 0x0040;
	file.writeUInt32BE(2, dsdbOffset);
	file.writeUInt32BE(0, dsdbOffset + 4);
	file.writeUInt32BE(records.length, dsdbOffset + 8);
	file.writeUInt32BE(1, dsdbOffset + 12);
	file.writeUInt32BE(4096, dsdbOffset + 16);

	const nodeOffset = base + 0x1000;
	file.writeUInt32BE(0, nodeOffset);
	file.writeUInt32BE(records.length, nodeOffset + 4);
	encodedRecords.copy(file, nodeOffset + 8);

	const allocOffset = base + 0x2000;
	file.writeUInt32BE(3, allocOffset);
	file.writeUInt32BE(0, allocOffset + 4);
	file.writeUInt32BE(0x0000200b, allocOffset + 8);
	file.writeUInt32BE(0x00000045, allocOffset + 12);
	file.writeUInt32BE(0x0000100c, allocOffset + 16);

	let cursor = allocOffset + 8 + 256 * 4;
	file.writeUInt32BE(1, cursor);
	cursor += 4;
	file[cursor] = 4;
	cursor += 1;
	file.write("DSDB", cursor, "ascii");
	cursor += 4;
	file.writeUInt32BE(1, cursor);
	cursor += 4;

	const freeListByWidth = new Map<number, number[]>([
		[5, [0x0020, 0x0060]],
		[7, [0x0080]],
		[8, [0x0100]],
		[9, [0x0200]],
		[10, [0x0400]],
		[11, [0x0800, 0x2800]],
		[12, [0x3000]],
	]);

	for (let width = 14; width <= 30; width++) {
		freeListByWidth.set(width, [1 << width]);
	}

	for (let width = 0; width < 32; width++) {
		const blocks = freeListByWidth.get(width) ?? [];
		file.writeUInt32BE(blocks.length, cursor);
		cursor += 4;

		for (const blkOffset of blocks) {
			file.writeUInt32BE(blkOffset >>> 0, cursor);
			cursor += 4;
		}
	}

	return file;
}
