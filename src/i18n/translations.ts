import { Language } from '../types/checkbook';

export const TRANSLATIONS: Record<
  Language,
  {
    appTitle: string;
    appSubtitle: string;
    tagline: string;
    tabs: {
      workspace: string;
      readback: string;
      tests: string;
      taiwan: string;
      evidence: string;
      ppt: string;
    };
    topBar: {
      homeCurrency: string;
      showIn: string;
      fxSynthetic: string;
      fxLive: string;
      fetchLiveFx: string;
      soundOn: string;
      soundOff: string;
      darkMode: string;
      lightMode: string;
      demo90s: string;
      pptDeck: string;
      resetPack: string;
    };
    filters: {
      searchPlaceholder: string;
      status: string;
      categories: string;
      people: string;
      currencies: string;
      all: string;
      verifiedBadgeTitle: string;
      zeroGuesses: string;
    };
    parser: {
      title: string;
      strictMode: string;
      looseMode: string;
      strictHint: string;
      looseHint: string;
      placeholder: string;
      parseBtn: string;
      itemizedBtn: string;
      onlineAiBtn: string;
      presetsLabel: string;
    };
    table: {
      dateItem: string;
      amount: string;
      payerSplit: string;
      status: string;
      settledNote: string;
      excludedNote: string;
      provisionalNote: string;
      inspect: string;
      empty: string;
    };
    insights: {
      settledTotal: string;
      excludedCount: string;
      safeToSpend: string;
      perWeekRemaining: string;
      semesterRunway: string;
      lastsUntilWeek: string;
      budgetCaps: string;
      whoPaysWhom: string;
      singleCurrencyNote: string;
      showTrail: string;
      hideTrail: string;
      recurringBills: string;
      noDebts: string;
    };
    statuses: {
      VERIFIED: string;
      NEEDS_INPUT: string;
      FLAGGED: string;
    };
  }
> = {
  en: {
    appTitle: 'No-Guess Student Checkbook',
    appSubtitle: 'Expense, Split-Bill & Event Ledger with Verification Guardrails',
    tagline: 'AI drafts · Humans confirm · Zero silent guesses',
    tabs: {
      workspace: 'Checkbook',
      readback: 'Read-Back & Export',
      tests: 'Tests & Failure Lab',
      taiwan: 'Taiwan & Int’l Hub',
      evidence: 'Contract & Demo',
      ppt: 'Interactive PPT',
    },
    topBar: {
      homeCurrency: 'Home',
      showIn: 'Display',
      fxSynthetic: 'Synthetic Snapshot',
      fxLive: 'Live Online FX',
      fetchLiveFx: 'Sync Live FX',
      soundOn: 'Sound On',
      soundOff: 'Muted',
      darkMode: 'Dark',
      lightMode: 'Light',
      demo90s: '90s Demo Guide',
      pptDeck: 'Present PPT',
      resetPack: 'Reset Sample Pack',
    },
    filters: {
      searchPlaceholder: 'Search notes, items, people…',
      status: 'Status',
      categories: 'Categories',
      people: 'People',
      currencies: 'Currencies',
      all: 'All',
      verifiedBadgeTitle: 'Verification Progress',
      zeroGuesses: 'Unconfirmed rows stay out of settled totals',
    },
    parser: {
      title: 'Messy Note Parser',
      strictMode: 'Iteration 2 · Strict No-Guess Contract',
      looseMode: 'Iteration 1 · Loose Prompt (Unsafe)',
      strictHint: 'Missing amounts, payers, or conditional promos become NEEDS_INPUT or FLAGGED.',
      looseHint: 'Simulates an unconstrained AI that guesses missing numbers & hides ambiguity.',
      placeholder:
        'Paste messy group chat notes (e.g. "Taxi back from station, Amy paid, split with Leo" or "Bento 4 x NT$95, Maya paid, split 4 ways")…',
      parseBtn: 'Parse Note',
      itemizedBtn: 'Itemized Receipt',
      onlineAiBtn: 'Online AI Key',
      presetsLabel: 'Try sample note:',
    },
    table: {
      dateItem: 'Date & Item',
      amount: 'Amount & Math',
      payerSplit: 'Payer & Split',
      status: 'Status',
      settledNote: 'Included in settled totals',
      excludedNote: 'Excluded from settled totals',
      provisionalNote: 'Provisional undiscounted price',
      inspect: 'Inspect',
      empty: 'No rows match your current filters.',
    },
    insights: {
      settledTotal: 'Settled Group Total',
      excludedCount: 'Pending / Excluded',
      safeToSpend: 'Safe-to-Spend This Week',
      perWeekRemaining: 'after bills, savings & confirmed spend',
      semesterRunway: 'Semester Runway',
      lastsUntilWeek: 'Money lasts until Week',
      budgetCaps: 'Category Budget Caps',
      whoPaysWhom: 'Who Pays Whom (Simplified)',
      singleCurrencyNote: 'Settled in one currency (TWD) to avoid scattered transfers',
      showTrail: 'Show arithmetic trail',
      hideTrail: 'Hide trail',
      recurringBills: 'Recurring & Subscriptions',
      noDebts: 'All verified balances are settled!',
    },
    statuses: {
      VERIFIED: 'VERIFIED',
      NEEDS_INPUT: 'NEEDS_INPUT',
      FLAGGED: 'FLAGGED',
    },
  },
  zh: {
    appTitle: '不亂猜學生帳本',
    appSubtitle: '具備防呆驗證護欄的記帳、分帳與活動預算工具',
    tagline: 'AI 草擬 · 人工確認 · 絕不偷偷猜測',
    tabs: {
      workspace: '帳本總覽',
      readback: '回讀稽核與匯出',
      tests: '測試與失敗恢復實驗室',
      taiwan: '台灣與國際學生模組',
      evidence: '任務契約與90秒演示',
      ppt: '互動簡報 PPT',
    },
    topBar: {
      homeCurrency: '家鄉幣別',
      showIn: '顯示幣別',
      fxSynthetic: '教學快照匯率',
      fxLive: '線上即時匯率',
      fetchLiveFx: '更新線上匯率',
      soundOn: '音效開啟',
      soundOff: '已靜音',
      darkMode: '深色',
      lightMode: '淺色',
      demo90s: '90秒演示引導',
      pptDeck: '播放互動 PPT',
      resetPack: '重設範例資料',
    },
    filters: {
      searchPlaceholder: '搜尋原始筆記、項目、成員…',
      status: '驗證狀態',
      categories: '六大分類',
      people: '成員篩選',
      currencies: '幣別',
      all: '全部',
      verifiedBadgeTitle: '帳本驗證進度',
      zeroGuesses: '未確認的項目絕不計入結算總額',
    },
    parser: {
      title: '雜亂筆記解析器',
      strictMode: '迭代 2 · 嚴格不亂猜契約',
      looseMode: '迭代 1 · 寬鬆提示詞 (不安全)',
      strictHint: '缺少金額、付款人或有條件折扣會標記為 NEEDS_INPUT 或 FLAGGED。',
      looseHint: '模擬未受限制的 AI 自行猜測金額與付款人，藉此示範回讀稽核如何抓錯。',
      placeholder:
        '貼上雜亂的群組對話筆記（例如：「從車站搭計程車回來，Amy 先付，和 Leo 平分」）…',
      parseBtn: '解析筆記',
      itemizedBtn: '逐項拆帳單',
      onlineAiBtn: '線上 AI 金鑰',
      presetsLabel: '快速範例：',
    },
    table: {
      dateItem: '日期與項目',
      amount: '金額與換算',
      payerSplit: '付款與分攤',
      status: '狀態標籤',
      settledNote: '已計入結算總額',
      excludedNote: '不計入結算總額',
      provisionalNote: '暫以原價標記（未確認折扣）',
      inspect: '檢視',
      empty: '沒有符合目前篩選條件的紀錄。',
    },
    insights: {
      settledTotal: '已驗證結算總額',
      excludedCount: '待補 / 排除項目',
      safeToSpend: '本週安全可動用預算',
      perWeekRemaining: '扣除固定帳單、儲蓄目標與已確認支出後',
      semesterRunway: '學期資金續航力',
      lastsUntilWeek: '資金可支撐至第',
      budgetCaps: '分類預算上限追蹤',
      whoPaysWhom: '誰該付給誰（最少轉帳路徑）',
      singleCurrencyNote: '統一以新台幣 (TWD) 結算，避免多幣別零碎轉帳',
      showTrail: '顯示算術推導過程',
      hideTrail: '隱藏推導過程',
      recurringBills: '固定帳單與訂閱追蹤',
      noDebts: '所有已驗證帳款均已平衡！',
    },
    statuses: {
      VERIFIED: '已驗證 VERIFIED',
      NEEDS_INPUT: '待補資料 NEEDS_INPUT',
      FLAGGED: '已標記警告 FLAGGED',
    },
  },
};
