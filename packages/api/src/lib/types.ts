export type BattingStats = {
	player: string;
	innings: number;
	runs: number;
	balls: number;
	notOuts: number;
	fours: number;
	sixes: number;
	ducks: number;
	thirties: number;
	fifties: number;
	highestScore: number;
	strikeRate: number;
	average: number;
};

export type OtherBattingStats = {
	player: string;
	innings: number;
	runs: number;
	balls: number;
	fours: number;
	sixes: number;
};

export type BowlingStats = {
	player: string;
	innings: number;
	runs: number;
	balls: number;
	wickets: number;
	dots: number;
	wides: number;
	noBalls: number;
	twoFR: number;
	threeFR: number;
	economy: number | null;
	average: number | null;
};

export type OtherBowlingStats = {
	player: string;
	innings: number;
	runs: number;
	balls: number;
	wickets: number;
	dots: number;
	wides: number;
};

export type FieldingStats = {
	player: string;
	innings: number;
	catches: number;
	runOuts: number;
};

export type POTMStats = {
	player: string;
	potm: number;
};

export type AttendanceStats = {
	player: string;
	attendance: string;
	percentage: number;
};

export type TeamInningStat = {
	team: string;
	score: string;
	overs: number;
	runRate: string;
	date: string;
};

export type TeamHighestChaseStat = {
	team: string;
	target: number;
	score: string;
	overs: number;
	potm: string;
	date: string;
};

export type TeamLowestDefendedStat = {
	team: string;
	target: number;
	score: string;
	overs: number;
	potm: string;
	date: string;
};

export type TeamConsecutiveWinsStat = {
	team: string;
	wins: number;
};

export type TeamStats = {
	team: string;
	series: number;
	winPercentage: number;
	runs: number;
	balls: number;
	wickets: number;
	strikeRate: number;
	allOut: number;
};

export type ExpenseStats = {
	ground: string;
	days: number;
	expense: number;
};

export type ExpenseSummary = {
	days: number;
	groundExpense: number;
	gearExpense: number;
	totalExpense: number;
};

export type ExpenseData = {
	summary: ExpenseSummary;
	expenses: ExpenseStats[];
};

export type TimelineFrame = {
	date: string;
	scores: Record<string, number>;
};

export type TimelineData = {
	players: string[];
	frames: TimelineFrame[];
};

export type ComparePlayersStats = {
	runs: number;
	balls: number;
	dots: number;
	fours: number;
	sixes: number;
	wickets: number;
	strikeRate: number;
	average: number | null;
	dotPercentage: number;
	boundaryPercentage: number;
};

export type ComparePlayersData = {
	player1: { name: string };
	player2: { name: string };
	p1BattingVsP2Bowling: ComparePlayersStats;
	p2BattingVsP1Bowling: ComparePlayersStats;
};

export type UserRole = "admin" | "user";

export type OAuthProvider = "github" | "google";

export type AuthUser = {
	id: string;
	email: string | null;
	name: string | null;
	avatar: string | null;
	role: UserRole;
};
