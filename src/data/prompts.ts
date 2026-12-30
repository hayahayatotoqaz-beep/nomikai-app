export type PromptIntensity = 'soft' | 'normal' | 'hard';
export type PromptGenre = 'classic' | 'talk' | 'imitate' | 'confess' | 'everyone';
export type DrinkMode = 'normal' | 'light' | 'nonalc';

export interface PromptItem {
  id: string;
  genre: PromptGenre;
  intensity: PromptIntensity;
  /** 通常プレイヤー向けのお題テキスト */
  text: string;
  /** ほろ酔い（少なめ）プレイヤー向けテキスト（省略時は自動変換） */
  lightText?: string;
  /** ノンアル・お酒NGプレイヤー向けの代替お題テキスト */
  nonAlcoholText: string;
  /** ユーザーが追加したカスタムお題かどうか */
  isCustom?: boolean;
  /** 有効/無効フラグ */
  enabled?: boolean;
}

export const GENRE_META: Record<PromptGenre, { label: string; emoji: string }> = {
  classic: { label: '王道飲み', emoji: '🍻' },
  talk: { label: 'トーク・質問', emoji: '💬' },
  imitate: { label: 'モノマネ・演技', emoji: '🎭' },
  confess: { label: '暴露・恋愛', emoji: '💘' },
  everyone: { label: '全員イベント', emoji: '🎉' },
};

export const INTENSITY_META: Record<
  PromptIntensity,
  { label: string; description: string }
> = {
  soft: { label: 'ソフト', description: 'ゆったり楽しめる軽めのお題中心' },
  normal: { label: 'ふつう', description: '飲み会の王道バランス！' },
  hard: { label: 'ハード', description: '攻めたお題や大盛り上がりネタも含む' },
};

export const DRINK_MODE_META: Record<
  DrinkMode,
  { label: string; shortLabel: string; badge: string }
> = {
  normal: { label: '通常（お酒OK）', shortLabel: '通常', badge: '🍺' },
  light: { label: 'ほろ酔い（少なめ）', shortLabel: '少なめ', badge: '🥂' },
  nonalc: { label: 'ノンアル・代替お題', shortLabel: 'ノンアル', badge: '🍵' },
};

/** プレイヤーの配慮モードに合わせてお題テキストを自動調整する */
export function resolvePromptText(prompt: PromptItem, mode: DrinkMode): string {
  if (mode === 'nonalc') {
    return prompt.nonAlcoholText;
  }
  if (mode === 'light') {
    if (prompt.lightText) return prompt.lightText;
    return prompt.text
      .replace(/一杯/g, 'ひとくち')
      .replace(/2口/g, 'ひとくち')
      .replace(/二口/g, 'ひとくち')
      .replace(/ぐいっと/g, 'ちょっとだけ');
  }
  return prompt.text;
}

export const DEFAULT_PROMPTS: PromptItem[] = [
  // --- 王道飲み (classic) ---
  {
    id: 'cl-01',
    genre: 'classic',
    intensity: 'soft',
    text: 'この駅の名物ドリンクを想像しながら「うめぇ〜！」と叫んでひとくち飲む！',
    nonAlcoholText: 'この駅の名物グルメを想像しながら食レポ風に「うめぇ〜！」と叫んでソフトドリンクをひとくち！',
  },
  {
    id: 'cl-02',
    genre: 'classic',
    intensity: 'soft',
    text: '右隣の人とグラスを合わせて「今日も最高！」と乾杯してひとくち飲む！',
    nonAlcoholText: '右隣の人とエア乾杯して「今日も最高！」と全力スマイルでソフトドリンクをひとくち！',
  },
  {
    id: 'cl-03',
    genre: 'classic',
    intensity: 'normal',
    text: '自分の「好きな居酒屋メニューBEST3」をテンポよく発表して一杯（または2口）飲む！',
    nonAlcoholText: '自分の「好きな居酒屋メニューBEST3」を通販番組風に熱く語ってソフトドリンクをひとくち！',
  },
  {
    id: 'cl-04',
    genre: 'classic',
    intensity: 'normal',
    text: '左隣の人のいいところを3秒以内に2つ褒めてから乾杯して飲む！',
    nonAlcoholText: '左隣の人のいいところを3秒以内に3つ全力で褒めちぎる！',
  },
  {
    id: 'cl-05',
    genre: 'classic',
    intensity: 'normal',
    text: '「おつかれさま！」を一番カッコいい声でキメてからぐいっと2口飲む！',
    nonAlcoholText: '「おつかれさま！」をアニメの主人公風のイケボ（またはヒロイン風）でキメてソフトドリンクを飲む！',
  },
  {
    id: 'cl-06',
    genre: 'classic',
    intensity: 'hard',
    text: '全員の視線を集めて「俺／私が一番楽しむぞー！」と乾杯の音頭をとって一杯飲む！',
    nonAlcoholText: '立ち上がって乾杯の音頭をミュージカル風に全力パフォーマンス！',
  },
  {
    id: 'cl-07',
    genre: 'classic',
    intensity: 'hard',
    text: '10秒間まばたき禁止チャレンジ！失敗したら追加でもうひとくち飲む！',
    nonAlcoholText: '10秒間まばたき禁止チャレンジ！失敗したら変顔を3秒キープ！',
  },
  {
    id: 'cl-08',
    genre: 'classic',
    intensity: 'soft',
    text: '今の自分のテンションを100点満点で発表してからひとくち飲む！',
    nonAlcoholText: '今の自分のテンションを100点満点で発表し、全身ポーズで表現する！',
  },

  // --- トーク・質問 (talk) ---
  {
    id: 'tk-01',
    genre: 'talk',
    intensity: 'soft',
    text: '最近いちばん笑った出来事を15秒で語ってからひとくち飲む！',
    nonAlcoholText: '最近いちばん笑った出来事を身振り手振り付きで15秒語る！',
  },
  {
    id: 'tk-02',
    genre: 'talk',
    intensity: 'soft',
    text: 'もし100万円が明日の朝ふってきたら何に使う？語ってから乾杯して飲む！',
    nonAlcoholText: 'もし100万円が明日の朝ふってきたら何に使う？30秒以内でプレゼンする！',
  },
  {
    id: 'tk-03',
    genre: 'talk',
    intensity: 'normal',
    text: 'このメンバーの中で「無人島に1人連れて行くなら誰？」理由付きで答えて2口飲む！',
    nonAlcoholText: 'このメンバーの中で「無人島に1人連れて行くなら誰？」熱く語ってソフトドリンクで乾杯！',
  },
  {
    id: 'tk-04',
    genre: 'talk',
    intensity: 'normal',
    text: '人生で一番「やらかした！」と思ったプチ失敗談を話して飲む！',
    nonAlcoholText: '人生で一番「やらかした！」と思ったプチ失敗談をニュースキャスター風に語る！',
  },
  {
    id: 'tk-05',
    genre: 'talk',
    intensity: 'normal',
    text: 'スマホのカメラロールで「最近撮った食べ物写真」をみんなに見せてひとくち飲む！',
    nonAlcoholText: 'スマホのカメラロールで「最近撮ったお気に入り写真」を1枚見せて解説する！',
  },
  {
    id: 'tk-06',
    genre: 'talk',
    intensity: 'soft',
    text: '今いちばん行きたい旅行先と、そこで食べたいものを語ってからひとくち飲む！',
    nonAlcoholText: '今いちばん行きたい旅行先を旅行ガイド風に30秒アピール！',
  },
  {
    id: 'tk-07',
    genre: 'talk',
    intensity: 'hard',
    text: '左隣の人から出された「どんな質問でも1つ」に正直に答えてから一杯飲む！',
    nonAlcoholText: '左隣の人から出された「どんな質問でも1つ」に5秒以内に正直に答える！',
  },
  {
    id: 'tk-08',
    genre: 'talk',
    intensity: 'normal',
    text: '実は密かに持っている「ちょっとした自慢」を披露してから乾杯して飲む！',
    nonAlcoholText: '実は密かに持っている「ちょっとした自慢」をドヤ顔で披露する！',
  },

  // --- モノマネ・演技 (imitate) ---
  {
    id: 'im-01',
    genre: 'imitate',
    intensity: 'soft',
    text: '電車の車掌さんになりきって「まもなく乾杯駅〜！」とアナウンスしてからひとくち飲む！',
    nonAlcoholText: '電車の車掌さんになりきって、今止まった駅の車内アナウンスを全力でやり切る！',
  },
  {
    id: 'im-02',
    genre: 'imitate',
    intensity: 'normal',
    text: 'テレビCMのナレーター風に「このお酒（飲み物）のキャッチコピー」を読み上げて飲む！',
    nonAlcoholText: '手元のグラスを持って、超有名飲料のCM撮影風に10秒演技する！',
  },
  {
    id: 'im-03',
    genre: 'imitate',
    intensity: 'normal',
    text: '好きな有名人・アニメキャラのモノマネを一言やってから2口飲む！（似てなくてもOK）',
    nonAlcoholText: '好きな有名人・アニメキャラのモノマネを全力でやり切る！（みんなに当ててもらおう）',
  },
  {
    id: 'im-04',
    genre: 'imitate',
    intensity: 'normal',
    text: '超高級ソムリエになりきって今飲んでいるドリンクの香り・味を語ってから飲む！',
    nonAlcoholText: '超高級ソムリエになりきってソフトドリンク（またはお水）を30秒テイスティング解説！',
  },
  {
    id: 'im-05',
    genre: 'imitate',
    intensity: 'hard',
    text: 'このメンバーの中の誰か1人のモノマネを披露して、当ててもらってから乾杯して飲む！',
    nonAlcoholText: 'このメンバーの中の誰か1人のモノマネを披露して、全員に当ててもらう！',
  },
  {
    id: 'im-06',
    genre: 'imitate',
    intensity: 'soft',
    text: '語尾に「〜にゃん」を付けて今の感想を一言言ってからひとくち飲む！',
    nonAlcoholText: '次の自分の番まで、1回だけ語尾に「〜にゃん」を付けてリアクションする！',
  },
  {
    id: 'im-07',
    genre: 'imitate',
    intensity: 'hard',
    text: '大物ハリウッド俳優が受賞スピーチするテンションで感謝を述べて一杯飲む！',
    nonAlcoholText: 'アカデミー賞受賞スピーチ風に、今日集まったメンバーへ感謝を熱弁する！',
  },

  // --- 暴露・恋愛 (confess) ---
  {
    id: 'cf-01',
    genre: 'confess',
    intensity: 'soft',
    text: 'キュンとする異性（または人）の仕草を1つ語ってからひとくち飲む！',
    nonAlcoholText: 'キュンとする仕草を1つ、自分で実演しながら語ってソフトドリンクをひとくち！',
  },
  {
    id: 'cf-02',
    genre: 'confess',
    intensity: 'normal',
    text: '初恋の思い出を10秒だけ語ってから乾杯して2口飲む！',
    nonAlcoholText: '初恋の思い出を青春ドラマの予告編風に10秒で語る！',
  },
  {
    id: 'cf-03',
    genre: 'confess',
    intensity: 'normal',
    text: 'このメンバーの中で「一番モテそう！」と思う人を指さして理由を言って飲む！',
    nonAlcoholText: 'このメンバーの中で「一番モテそう！」と思う人を全力プレゼンする！',
  },
  {
    id: 'cf-04',
    genre: 'confess',
    intensity: 'hard',
    text: '今まで誰にも言っていなかった「ちょっとした秘密」を1つ解禁して一杯飲む！',
    nonAlcoholText: '今まで誰にも言っていなかった「ちょっとした秘密」を1つ解禁してソフトドリンクで乾杯！',
  },
  {
    id: 'cf-05',
    genre: 'confess',
    intensity: 'hard',
    text: '過去の黒歴史エピソードを1つだけ披露して、みんなの拍手とともに飲む！',
    nonAlcoholText: '過去の黒歴史エピソードを1つ披露し、最後は決めポーズで締める！',
  },
  {
    id: 'cf-06',
    genre: 'confess',
    intensity: 'normal',
    text: '理想のデートプランを30秒以内に語ってからひとくち飲む！',
    nonAlcoholText: '理想のデートプランを30秒以内にプレゼンし、みんなに採点してもらう！',
  },

  // --- 全員イベント (everyone) ---
  {
    id: 'ev-01',
    genre: 'everyone',
    intensity: 'soft',
    text: '【全員参加】せーの！で好きな食べ物を叫ぼう！かぶった人同士で仲良く乾杯してひとくち！',
    nonAlcoholText: '【全員参加】せーの！で好きな食べ物を叫ぼう！かぶった人同士でハイタッチ＆ソフトドリンク乾杯！',
  },
  {
    id: 'ev-02',
    genre: 'everyone',
    intensity: 'normal',
    text: '【全員参加】山手線ゲーム「居酒屋メニュー」！最初に詰まった人が2口飲む！（ソフトドリンクOK）',
    nonAlcoholText: '【全員参加】山手線ゲーム「居酒屋メニュー」！最初に詰まった人が変顔3秒＆ソフトドリンクひとくち！',
  },
  {
    id: 'ev-03',
    genre: 'everyone',
    intensity: 'normal',
    text: '【全員参加】指スマ（いっせーのーせ）1回勝負！勝った人以外が全員ひとくち飲む！',
    nonAlcoholText: '【全員参加】指スマ（いっせーのーせ）1回勝負！勝った人に全員で拍手＆ひとくち！',
  },
  {
    id: 'ev-04',
    genre: 'everyone',
    intensity: 'soft',
    text: '【全員参加】今日いちばん遠くから来た人と一番近くから来た人で乾杯！全員もひとくち！',
    nonAlcoholText: '【全員参加】今日いちばん遠くから来た人に拍手！全員でグラスを上げて乾杯！',
  },
  {
    id: 'ev-05',
    genre: 'everyone',
    intensity: 'hard',
    text: '【全員参加】「今いちばん酔ってると思う人」をせーので指さし！最多票の人が水を飲んでリセット＆他全員ひとくち！',
    nonAlcoholText: '【全員参加】「今いちばんテンション高い人」をせーので指さし！選ばれた人が決めポーズ披露！',
  },
  {
    id: 'ev-06',
    genre: 'everyone',
    intensity: 'normal',
    text: '【全員参加】5秒で「自分の誕生日が早い順」に並び順を言えたら全員セーフ＆乾杯！',
    nonAlcoholText: '【全員参加】5秒で「自分の誕生日が早い順」を確認できたら全員で拍手乾杯！',
  },
];

/** 青マス（プラス駅）でランダムに出るラッキーアクション */
export const BLUE_STATION_EVENTS = [
  'ラッキー乾杯！好きな相手を1人指名して「ひとくち」飲ませよう（ノンアルはモノマネ1つ）！',
  'ほろ酔いブレイク！自分はお水をひとくち飲んで回復＆ポイントGET！',
  'ご褒美タイム！右隣の人に全力で拍手してもらってからポイントGET！',
  '指名トーク権！好きな相手1人に「今いちばん気になってること」を質問できる！',
];
