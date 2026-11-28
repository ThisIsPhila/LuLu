import type { DateTabMeta, HabitRow, SpreadData, TaskItem, TimeBlock } from './notebook';

export const DATE_TABS: DateTabMeta[] = [
  // JAN (5 weeks: WK1–WK5)
  { id: 'jan-1', month: 'JAN', weekNumber: 1, shortLabel: 'WK1', weekIndex: 0, dateLabel: 'Monday, january 2', dayOfWeek: 1 },
  { id: 'jan-2', month: 'JAN', weekNumber: 2, shortLabel: 'WK2', weekIndex: 1, dateLabel: 'Monday, january 9', dayOfWeek: 1 },
  { id: 'jan-3', month: 'JAN', weekNumber: 3, shortLabel: 'WK3', weekIndex: 2, dateLabel: 'Tuesday, january 17', dayOfWeek: 2 },
  { id: 'jan-4', month: 'JAN', weekNumber: 4, shortLabel: 'WK4', weekIndex: 3, dateLabel: 'Tuesday, january 24', dayOfWeek: 2 },
  { id: 'jan-5', month: 'JAN', weekNumber: 5, shortLabel: 'WK5', weekIndex: 4, dateLabel: 'Tuesday, january 31', dayOfWeek: 2 },
  // FEB (4 weeks: WK6–WK9)
  { id: 'feb-1', month: 'FEB', weekNumber: 6, shortLabel: 'WK6', weekIndex: 0, dateLabel: 'Tuesday, february 7', dayOfWeek: 2 },
  { id: 'feb-2', month: 'FEB', weekNumber: 7, shortLabel: 'WK7', weekIndex: 1, dateLabel: 'Tuesday, february 14', dayOfWeek: 2 },
  { id: 'feb-3', month: 'FEB', weekNumber: 8, shortLabel: 'WK8', weekIndex: 2, dateLabel: 'Wednesday, february 22', dayOfWeek: 3 },
  { id: 'feb-4', month: 'FEB', weekNumber: 9, shortLabel: 'WK9', weekIndex: 3, dateLabel: 'Tuesday, february 28', dayOfWeek: 2 },
  // MAR (4 weeks: WK10–WK13)
  { id: 'mar-1', month: 'MAR', weekNumber: 10, shortLabel: 'WK10', weekIndex: 0, dateLabel: 'Tuesday, march 7', dayOfWeek: 2 },
  { id: 'mar-2', month: 'MAR', weekNumber: 11, shortLabel: 'WK11', weekIndex: 1, dateLabel: 'Wednesday, march 15', dayOfWeek: 3 },
  { id: 'mar-3', month: 'MAR', weekNumber: 12, shortLabel: 'WK12', weekIndex: 2, dateLabel: 'Wednesday, march 22', dayOfWeek: 3 },
  { id: 'mar-4', month: 'MAR', weekNumber: 13, shortLabel: 'WK13', weekIndex: 3, dateLabel: 'Wednesday, march 29', dayOfWeek: 3 },
  // APR (4 weeks: WK14–WK17)
  { id: 'apr-1', month: 'APR', weekNumber: 14, shortLabel: 'WK14', weekIndex: 0, dateLabel: 'Wednesday, april 5', dayOfWeek: 3 },
  { id: 'apr-2', month: 'APR', weekNumber: 15, shortLabel: 'WK15', weekIndex: 1, dateLabel: 'Thursday, april 13', dayOfWeek: 4 },
  { id: 'apr-3', month: 'APR', weekNumber: 16, shortLabel: 'WK16', weekIndex: 2, dateLabel: 'Thursday, april 20', dayOfWeek: 4 },
  { id: 'apr-4', month: 'APR', weekNumber: 17, shortLabel: 'WK17', weekIndex: 3, dateLabel: 'Thursday, april 27', dayOfWeek: 4 },
  // MAY (5 weeks: WK18–WK22)
  { id: 'may-1', month: 'MAY', weekNumber: 18, shortLabel: 'WK18', weekIndex: 0, dateLabel: 'Wednesday, may 3', dayOfWeek: 3 },
  { id: 'may-2', month: 'MAY', weekNumber: 19, shortLabel: 'WK19', weekIndex: 1, dateLabel: 'Wednesday, may 10', dayOfWeek: 3 },
  { id: 'may-3', month: 'MAY', weekNumber: 20, shortLabel: 'WK20', weekIndex: 2, dateLabel: 'Wednesday, may 17', dayOfWeek: 3 },
  { id: 'may-4', month: 'MAY', weekNumber: 21, shortLabel: 'WK21', weekIndex: 3, dateLabel: 'Wednesday, may 24', dayOfWeek: 3 },
  { id: 'may-5', month: 'MAY', weekNumber: 22, shortLabel: 'WK22', weekIndex: 4, dateLabel: 'Wednesday, may 31', dayOfWeek: 3 },
  // JUN (4 weeks: WK23–WK26)
  { id: 'jun-1', month: 'JUN', weekNumber: 23, shortLabel: 'WK23', weekIndex: 0, dateLabel: 'Wednesday, june 7', dayOfWeek: 3 },
  { id: 'jun-2', month: 'JUN', weekNumber: 24, shortLabel: 'WK24', weekIndex: 1, dateLabel: 'Wednesday, june 14', dayOfWeek: 3 },
  { id: 'jun-3', month: 'JUN', weekNumber: 25, shortLabel: 'WK25', weekIndex: 2, dateLabel: 'Thursday, june 22', dayOfWeek: 4 },
  { id: 'jun-4', month: 'JUN', weekNumber: 26, shortLabel: 'WK26', weekIndex: 3, dateLabel: 'Thursday, june 29', dayOfWeek: 4 },
  // JUL (4 weeks: WK27–WK30)
  { id: 'jul-1', month: 'JUL', weekNumber: 27, shortLabel: 'WK27', weekIndex: 0, dateLabel: 'Thursday, july 6', dayOfWeek: 4 },
  { id: 'jul-2', month: 'JUL', weekNumber: 28, shortLabel: 'WK28', weekIndex: 1, dateLabel: 'Thursday, july 13', dayOfWeek: 4 },
  { id: 'jul-3', month: 'JUL', weekNumber: 29, shortLabel: 'WK29', weekIndex: 2, dateLabel: 'Thursday, july 20', dayOfWeek: 4 },
  { id: 'jul-4', month: 'JUL', weekNumber: 30, shortLabel: 'WK30', weekIndex: 3, dateLabel: 'Thursday, july 27', dayOfWeek: 4 },
  // AUG (5 weeks: WK31–WK35)
  { id: 'aug-1', month: 'AUG', weekNumber: 31, shortLabel: 'WK31', weekIndex: 0, dateLabel: 'Wednesday, august 2', dayOfWeek: 3 },
  { id: 'aug-2', month: 'AUG', weekNumber: 32, shortLabel: 'WK32', weekIndex: 1, dateLabel: 'Wednesday, august 9', dayOfWeek: 3 },
  { id: 'aug-3', month: 'AUG', weekNumber: 33, shortLabel: 'WK33', weekIndex: 2, dateLabel: 'Wednesday, august 16', dayOfWeek: 3 },
  { id: 'aug-4', month: 'AUG', weekNumber: 34, shortLabel: 'WK34', weekIndex: 3, dateLabel: 'Wednesday, august 23', dayOfWeek: 3 },
  { id: 'aug-5', month: 'AUG', weekNumber: 35, shortLabel: 'WK35', weekIndex: 4, dateLabel: 'Wednesday, august 30', dayOfWeek: 3 },
  // SEP (4 weeks: WK36–WK39)
  { id: 'sep-1', month: 'SEP', weekNumber: 36, shortLabel: 'WK36', weekIndex: 0, dateLabel: 'Wednesday, september 6', dayOfWeek: 3 },
  { id: 'sep-2', month: 'SEP', weekNumber: 37, shortLabel: 'WK37', weekIndex: 1, dateLabel: 'Thursday, september 14', dayOfWeek: 4 },
  { id: 'sep-3', month: 'SEP', weekNumber: 38, shortLabel: 'WK38', weekIndex: 2, dateLabel: 'Thursday, september 21', dayOfWeek: 4 },
  { id: 'sep-4', month: 'SEP', weekNumber: 39, shortLabel: 'WK39', weekIndex: 3, dateLabel: 'Thursday, september 28', dayOfWeek: 4 },
  // OCT (4 weeks: WK40–WK43)
  { id: 'oct-1', month: 'OCT', weekNumber: 40, shortLabel: 'WK40', weekIndex: 0, dateLabel: 'Thursday, october 5', dayOfWeek: 4 },
  { id: 'oct-2', month: 'OCT', weekNumber: 41, shortLabel: 'WK41', weekIndex: 1, dateLabel: 'Thursday, october 12', dayOfWeek: 4 },
  { id: 'oct-3', month: 'OCT', weekNumber: 42, shortLabel: 'WK42', weekIndex: 2, dateLabel: 'Thursday, october 19', dayOfWeek: 4 },
  { id: 'oct-4', month: 'OCT', weekNumber: 43, shortLabel: 'WK43', weekIndex: 3, dateLabel: 'Thursday, october 26', dayOfWeek: 4 },
  // NOV (4 weeks: WK44–WK47)
  { id: 'nov-1', month: 'NOV', weekNumber: 44, shortLabel: 'WK44', weekIndex: 0, dateLabel: 'Friday, november 3', dayOfWeek: 5 },
  { id: 'nov-2', month: 'NOV', weekNumber: 45, shortLabel: 'WK45', weekIndex: 1, dateLabel: 'Thursday, november 9', dayOfWeek: 4 },
  { id: 'nov-3', month: 'NOV', weekNumber: 46, shortLabel: 'WK46', weekIndex: 2, dateLabel: 'Wednesday, november 15', dayOfWeek: 3 },
  { id: 'nov-4', month: 'NOV', weekNumber: 47, shortLabel: 'WK47', weekIndex: 3, dateLabel: 'Wednesday, november 22', dayOfWeek: 3 },
  // DEC (5 weeks: WK48–WK52)
  { id: 'dec-1', month: 'DEC', weekNumber: 48, shortLabel: 'WK48', weekIndex: 0, dateLabel: 'Monday, december 4', dayOfWeek: 1 },
  { id: 'dec-2', month: 'DEC', weekNumber: 49, shortLabel: 'WK49', weekIndex: 1, dateLabel: 'Monday, december 11', dayOfWeek: 1 },
  { id: 'dec-3', month: 'DEC', weekNumber: 50, shortLabel: 'WK50', weekIndex: 2, dateLabel: 'Friday, december 15', dayOfWeek: 5 },
  { id: 'dec-4', month: 'DEC', weekNumber: 51, shortLabel: 'WK51', weekIndex: 3, dateLabel: 'Thursday, december 21', dayOfWeek: 4 },
  { id: 'dec-5', month: 'DEC', weekNumber: 52, shortLabel: 'WK52', weekIndex: 4, dateLabel: 'Tuesday, december 26', dayOfWeek: 2 },
];

export const DEFAULT_TAB_ID = 'nov-4';

function task(id: string, text: string, done = false): TaskItem {
  return { id, text, done };
}

function habit(
  id: string,
  name: string,
  days: [boolean, boolean, boolean, boolean, boolean, boolean, boolean],
  reward: string,
): HabitRow {
  return { id, habit: name, days, reward };
}

function block(
  id: string,
  startSlot: number,
  span: number,
  label: string,
  borderColor: TimeBlock['borderColor'] = 'none',
  hasBracket = false,
): TimeBlock {
  return { id, startSlot, span, label, borderColor, hasBracket };
}

export function createBlankSpread(tab: DateTabMeta): SpreadData {
  return {
    tabId: tab.id,
    dateLabel: tab.dateLabel,
    dayOfWeek: tab.dayOfWeek,
    paperStyle: 'DOT',
    todaysFocus: '',
    gamechangerGoal: '',
    gamechangerTasks: [],
    personalTasks: [],
    workTasks: [],
    habits: [],
    selfMaintenance: '',
    bestThing: '',
    todayILearned: '',
    todayInOneWord: '',
    mood: null,
    timeBlocks: [],
    leftStickers: [],
    rightItems: [],
  };
}

function createNov4Spread(tab: DateTabMeta): SpreadData {
  return {
    tabId: tab.id,
    dateLabel: tab.dateLabel,
    dayOfWeek: tab.dayOfWeek,
    paperStyle: 'DOT',
    todaysFocus: 'Outline and film youtube video',
    gamechangerGoal: 'spend more time outside',
    gamechangerTasks: [
      task('nov4-gc-1', 'Eat meals outside', true),
      task('nov4-gc-2', 'Go for a walk', true),
      task('nov4-gc-3', 'Read on the patio', false),
    ],
    personalTasks: [
      task('nov4-p-1', 'Mow lawn and water plants', true),
      task('nov4-p-2', 'Return Wellness dog food and buy new one', true),
      task('nov4-p-3', 'Rake leaves and sweep backyard', false),
      task('nov4-p-4', 'Review expenses and update budget', false),
      task('nov4-p-5', 'Get car washed and vacuumed', true),
    ],
    workTasks: [
      task('nov4-w-1', 'Upload YouTube shorts', true),
      task('nov4-w-2', 'Review meeting notes and update Drive', true),
      task('nov4-w-3', 'Outline YouTube video, b-roll', true),
      task('nov4-w-4', 'Film YouTube and take break afterwards', true),
      task('nov4-w-5', 'Upload clips and convert media', false),
    ],
    habits: [
      habit('nov4-h-1', 'Meditate', [true, true, true, false, false, false, false], 'Carne asada'),
      habit('nov4-h-2', 'Go for a walk', [true, true, true, false, false, false, false], 'Acai bowl'),
      habit('nov4-h-3', 'Wake up before 7', [true, false, true, false, false, false, false], 'Rent a movie'),
      habit('nov4-h-4', 'Mobility routine', [false, true, true, false, false, false, false], 'Go to movies'),
      habit('nov4-h-5', 'Eat 4 servings of vegetables', [true, true, false, false, false, false, false], 'Buy a new book'),
      habit('nov4-h-6', 'Journal', [true, true, true, false, false, false, false], 'Get levis jeans'),
      habit('nov4-h-7', 'Record mood', [true, true, true, false, false, false, false], 'Beach day'),
      habit('nov4-h-8', 'Go outside', [true, true, true, false, false, false, false], 'Sleep in'),
      habit('nov4-h-9', 'Gallon of water', [false, true, true, false, false, false, false], 'Balboa Park'),
      habit('nov4-h-10', 'Sleep before 11', [true, true, false, false, false, false, false], 'Bed rot'),
    ],
    selfMaintenance: 'Set timer for EVERYTHING. Make sure to take breaks',
    bestThing: 'Flowers blooming in backyard',
    todayILearned: 'A better way for me to mow the lawn',
    todayInOneWord: 'Jazzy',
    mood: 3,
    timeBlocks: [
      block('nov4-tb-1', 7, 1, 'Quick gym sesh'),
      block('nov4-tb-2', 8, 2, 'Work'),
      block('nov4-tb-3', 10, 2, 'Outline YouTube video'),
      block('nov4-tb-4', 12, 4, 'Film YouTube', 'teal', true),
      block('nov4-tb-5', 16, 1, 'Lunch'),
      block('nov4-tb-6', 17, 1, 'Upload clips'),
      block('nov4-tb-7', 18, 1, 'Update calendar'),
      block('nov4-tb-8', 19, 3, 'Edit YouTube', 'none', true),
      block('nov4-tb-9', 22, 2, 'Schedule YouTube Shorts'),
      block('nov4-tb-10', 24, 2, 'Mow lawn and water plants', 'teal', true),
      block('nov4-tb-11', 26, 2, 'Pet Smart and car wash'),
      block('nov4-tb-12', 28, 2, 'Update budget', 'teal', true),
    ],
    leftStickers: [
      { id: 'nov4-ls-1', sticker: 'i-am-here-pin', x: 74, y: 8, width: 21, rotation: -3 },
      { id: 'nov4-ls-2', sticker: 'i-did-it-star', x: 38, y: 24, width: 14, rotation: 6 },
      { id: 'nov4-ls-3', sticker: 'close-my-tabs', x: 70, y: 82, width: 25, rotation: -2 },
    ],
    rightItems: [
      {
        id: 'nov4-ri-1',
        kind: 'sticker',
        sticker: 'love-what-u-do',
        x: 5,
        y: 3,
        width: 39,
        rotation: -2,
        zIndex: 2,
      },
      {
        id: 'nov4-ri-2',
        kind: 'goal-card',
        x: 51,
        y: 4,
        width: 42,
        zIndex: 2,
        title: 'TODAY, I WILL SPEND',
        minutes: '30',
        subtitle: 'MINS ON',
        body: 'my finances',
      },
      {
        id: 'nov4-ri-3',
        kind: 'reward-card',
        x: 51,
        y: 23,
        width: 42,
        zIndex: 2,
        title: 'I WILL REWARD MYSELF WITH:',
        body: 'Walk at the beach',
        highlightColor: 'yellow',
      },
      {
        id: 'nov4-ri-4',
        kind: 'music',
        x: 5,
        y: 42,
        width: 41,
        zIndex: 3,
        trackTitle: "Throw Some D's",
        trackArtist: 'Rich Boy, Polow Da Don',
        trackElapsed: '1:42',
        trackDuration: '4:01',
        trackProgress: 42,
        musicTheme: 'stone',
      },
      {
        id: 'nov4-ri-5',
        kind: 'sticker',
        sticker: 'i-got-this-pill',
        x: 7,
        y: 63,
        width: 36,
        rotation: -3,
        zIndex: 4,
      },
      {
        id: 'nov4-ri-6',
        kind: 'journal-block',
        x: 50,
        y: 38,
        width: 44,
        zIndex: 2,
        title: "where i'm at",
        highlightColor: 'yellow',
        lines: [
          'Feeling energized after getting outside in the morning sun.',
          'Steady pace on filming today — breaks really helped me stay fresh.',
          'Excited to wrap up the budget tonight and unwind by the water.',
        ],
      },
      {
        id: 'nov4-ri-7',
        kind: 'journal-block',
        x: 5,
        y: 78,
        width: 43,
        zIndex: 2,
        title: 'what i need',
        highlightColor: 'yellow',
        lines: [
          'Protect focus blocks from tab-hopping.',
          'Drink a full glass of water between edits.',
          'Unplug by 9:30 PM with a good book.',
        ],
      },
      {
        id: 'nov4-ri-8',
        kind: 'note-to-self',
        x: 52,
        y: 69,
        width: 41,
        zIndex: 3,
        title: 'Myself',
        handle: '@anotetoself',
        body: '"I am on the right path."',
      },
    ],
  };
}

function createDec5Spread(tab: DateTabMeta): SpreadData {
  return {
    tabId: tab.id,
    dateLabel: tab.dateLabel,
    dayOfWeek: tab.dayOfWeek,
    paperStyle: 'DOT',
    todaysFocus: 'Year-end reflection & 2024 planner setup',
    gamechangerGoal: 'slow down & reset intentionally',
    gamechangerTasks: [
      task('dec5-gc-1', 'Morning coffee without phone', true),
      task('dec5-gc-2', 'Afternoon walk around the block', true),
      task('dec5-gc-3', 'Cozy movie night', false),
    ],
    personalTasks: [
      task('dec5-p-1', 'Clean desk & archive old notebooks', true),
      task('dec5-p-2', 'Organize camera roll & cloud backups', true),
      task('dec5-p-3', 'Pick up groceries for the week', false),
      task('dec5-p-4', 'Return library books', false),
      task('dec5-p-5', 'Water indoor plants', true),
    ],
    workTasks: [
      task('dec5-w-1', 'Draft Q1 content calendar', true),
      task('dec5-w-2', 'Review 2023 analytics highlights', true),
      task('dec5-w-3', 'Set up 2024 Notion & paper spread', false),
      task('dec5-w-4', 'Clear inbox to zero', true),
      task('dec5-w-5', 'Brainstorm January video hooks', false),
    ],
    habits: [
      habit('dec5-h-1', 'Meditate', [true, true, false, false, false, false, false], 'Matcha latte'),
      habit('dec5-h-2', 'Go for a walk', [true, true, false, false, false, false, false], 'Podcast time'),
      habit('dec5-h-3', 'Wake up before 7', [false, true, false, false, false, false, false], 'Slow morning'),
      habit('dec5-h-4', 'Mobility routine', [true, true, false, false, false, false, false], 'Warm bath'),
      habit('dec5-h-5', 'Eat 4 servings of vegetables', [true, false, false, false, false, false, false], 'New mug'),
      habit('dec5-h-6', 'Journal', [true, true, false, false, false, false, false], 'Candle lit'),
      habit('dec5-h-7', 'Record mood', [true, true, false, false, false, false, false], 'Sticker pack'),
      habit('dec5-h-8', 'Go outside', [true, true, false, false, false, false, false], 'Park bench'),
      habit('dec5-h-9', 'Gallon of water', [true, false, false, false, false, false, false], 'Herbal tea'),
      habit('dec5-h-10', 'Sleep before 11', [true, false, false, false, false, false, false], 'Read chapter'),
    ],
    selfMaintenance: 'Keep the pace gentle — no rushing through the holiday week',
    bestThing: 'Quiet morning journaling with warm tea',
    todayILearned: 'Leaving margin on the calendar creates space for real ideas',
    todayInOneWord: 'Grounded',
    mood: 4,
    timeBlocks: [
      block('dec5-tb-1', 6, 2, 'Slow coffee & stretch'),
      block('dec5-tb-2', 8, 3, '2023 year reflection', 'sand', true),
      block('dec5-tb-3', 12, 2, '2024 planner setup', 'teal', true),
      block('dec5-tb-4', 15, 2, 'Lunch & patio read'),
      block('dec5-tb-5', 18, 2, 'Q1 content brainstorm'),
      block('dec5-tb-6', 21, 2, 'Errands & groceries'),
      block('dec5-tb-7', 26, 3, 'Movie night: Poor Things', 'coral', true),
    ],
    leftStickers: [
      { id: 'dec5-ls-1', sticker: 'i-am-here-pin', x: 74, y: 12, width: 21, rotation: 2 },
    ],
    rightItems: [
      {
        id: 'dec5-ri-1',
        kind: 'sticker',
        sticker: 'i-got-this-lift',
        x: 5,
        y: 3,
        width: 37,
        rotation: -3,
        zIndex: 2,
      },
      {
        id: 'dec5-ri-2',
        kind: 'watchlist',
        x: 47,
        y: 3,
        width: 48,
        zIndex: 2,
        title: 'movies to watch',
        watchlist: [
          { id: 'wl-1', title: 'the marvels', done: true, rating: 2 },
          { id: 'wl-2', title: 'hunger games', done: true, rating: 1 },
          { id: 'wl-3', title: 'may december', done: true, rating: 4 },
          { id: 'wl-4', title: 'saltburn', done: true, rating: 3 },
          { id: 'wl-5', title: 'wonka', done: true, rating: 4 },
          { id: 'wl-6', title: 'poor things', done: true, rating: 5 },
          { id: 'wl-7', title: 'all of us strangers', done: false, rating: 0 },
          { id: 'wl-8', title: 'american fiction', done: false, rating: 0 },
          { id: 'wl-9', title: 'godzilla minus one', done: false, rating: 0 },
        ],
      },
      {
        id: 'dec5-ri-3',
        kind: 'checklist-block',
        x: 5,
        y: 38,
        width: 38,
        zIndex: 2,
        groups: [
          {
            id: 'dec5-cg-1',
            heading: 'prep for 2024',
            items: [
              { id: 'dec5-ci-1', text: 'year reflection', done: false },
              { id: 'dec5-ci-2', text: 'set up 2024 planner', done: false },
              { id: 'dec5-ci-3', text: 'pick word of the year', done: false, indent: true, arrow: true },
              { id: 'dec5-ci-4', text: 'audit habits & routines', done: false, indent: true, arrow: true },
            ],
          },
        ],
      },
      {
        id: 'dec5-ri-4',
        kind: 'music',
        x: 48,
        y: 40,
        width: 46,
        zIndex: 3,
        trackTitle: 'Murder On The Dancefloor',
        trackArtist: 'Sophie Ellis-Bextor',
        trackElapsed: '1:54',
        trackDuration: '3:50',
        trackProgress: 49,
        musicTheme: 'sage',
      },
      {
        id: 'dec5-ri-5',
        kind: 'journal-block',
        x: 48,
        y: 58,
        width: 46,
        zIndex: 2,
        title: 'saltburn note',
        highlightColor: 'none',
        lines: [
          'Still thinking about that final mansion scene & needle drop.',
          'Lush 4:3 framing made every corridor feel electric.',
        ],
      },
      {
        id: 'dec5-ri-6',
        kind: 'braindump',
        x: 5,
        y: 59,
        width: 40,
        zIndex: 2,
        title: 'brain dump',
        groups: [
          {
            id: 'dec5-bd-1',
            items: [
              { id: 'bd-1', text: 'Start 2024 with fewer, deeper goals', done: false },
              { id: 'bd-1a', text: 'cap active projects at 3', done: false, indent: true, arrow: true },
              { id: 'bd-2', text: 'Build a Sunday evening reset ritual', done: false },
              { id: 'bd-2a', text: 'tea + weekly review + tidy desk', done: false, indent: true, arrow: true },
              { id: 'bd-3', text: 'Print favorite 2023 photos for studio wall', done: false },
              { id: 'bd-4', text: 'Keep analog-style daily check-ins consistent', done: false },
              { id: 'bd-5', text: 'Finish Oscar watchlist before mid-January', done: false },
              { id: 'bd-5a', text: 'double feature this weekend', done: false, indent: true, arrow: true },
              { id: 'bd-6', text: 'More creative mornings before checking email', done: false },
            ],
          },
        ],
      },
      {
        id: 'dec5-ri-7',
        kind: 'sticker',
        sticker: 'you-are-doing-amazing',
        x: 53,
        y: 74,
        width: 39,
        rotation: 3,
        zIndex: 4,
      },
    ],
  };
}

export function createDefaultSpreads(): Record<string, SpreadData> {
  const spreads: Record<string, SpreadData> = {};
  for (const tab of DATE_TABS) {
    if (tab.id === 'nov-4') {
      spreads[tab.id] = createNov4Spread(tab);
    } else if (tab.id === 'dec-5') {
      spreads[tab.id] = createDec5Spread(tab);
    } else {
      spreads[tab.id] = createBlankSpread(tab);
    }
  }
  return spreads;
}
