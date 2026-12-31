/* JOKER: Folie à Deux TV — データ定義（日本語） */
window.JOKER_DATA = {
  film: {
    title: "ジョーカー：フォリ・ア・ドゥ",
    original: "Joker: Folie à Deux",
    copy: "世界は、舞台。",
    subcopy: "世紀のショーが始まる――その笑いはもう、誰にも止められない。",
    release: "2024年10月11日（金）",
    runtime: "138分",
    rating: "PG12",
    country: "アメリカ",
    genres: "ドラマ／クライム／スリラー／ミュージカル",
    distributor: "ワーナー・ブラザース映画",
    officialSite: "https://wwws.warnerbros.co.jp/jokermovie/",
    eiga: "https://eiga.com/movie/98960/",
    filmarks: "https://filmarks.com/movies/104708",
    synopsis: [
      "「バットマン」に悪役として登場するジョーカーの誕生秘話を描き、第76回ベネチア国際映画祭で金獅子賞、第92回アカデミー賞で主演男優賞を受賞した『ジョーカー』の続編。",
      "理不尽な世の中で社会への反逆者、民衆の代弁者として祭り上げられたジョーカー。そんな彼の前にリーという謎めいた女性が現れる。ジョーカーの狂気はリーへ、そして群衆へと伝播し、拡散していく。孤独で心優しかった男が悪のカリスマとなって暴走し、世界を巻き込む新たな事件が起こる。",
      "トッド・フィリップス監督をはじめ、脚本のスコット・シルバー、撮影のローレンス・シャー、前作でアカデミー作曲賞を受賞した音楽のヒドゥル・グドナドッティルら主要スタッフも続投。第81回ベネチア国際映画祭コンペティション部門出品。"
    ]
  },

  trailers: [
    { id: "76Xe0ZjonaE", title: "予告編", sub: "2024年10月11日（金）公開 ・ 本予告", badge: "日本語字幕" },
    { id: "DwkQVcF_9jk", title: "ファイナル予告", sub: "公開直前 ・ ファイナル予告編", badge: "日本語字幕" },
    { id: "Rm-DX43hBEY", title: "冒頭10分映像（無料）", sub: "3.5 ブルーレイ＆DVDリリース／デジタル配信中", badge: "公式映像" }
  ],
  playlistUrl: "https://www.youtube.com/playlist?list=PLizFMbnOjAaXZ8Wavhv9nGMCakY_rfj_g",

  /* 公式配信（2026年12月時点／映画.com・Filmarks調べ） */
  serviceGroups: ["見放題", "レンタル", "購入", "宅配"],
  services: [
    { id: "prime", name: "Prime Video", group: "見放題", price: "月額600円〜（Prime会員）", note: "初回30日間無料体験 ・ ダウンロード可", color: "#00a8e1",
      url: "https://www.amazon.co.jp/gp/video/detail/B0DH2WPMWZ",
      keys: ["ぷらいむびでお", "ぷらいむ", "あまぞん", "amazon", "primevideo", "amazonprime"] },
    { id: "hulu", name: "Hulu", group: "見放題", price: "月額1,026円", note: "見放題 ・ ダウンロード可", color: "#1ce783",
      url: "https://www.hulu.jp/joker-folie-a-deux",
      keys: ["ふーるー", "hulu"] },
    { id: "unext", name: "U-NEXT", group: "レンタル", price: "199円", note: "月額2,189円 ・ 初回31日間無料 ・ 毎月1,200ポイント付与", color: "#a78bfa",
      url: "https://www.video.unext.jp/title/SID0161277",
      keys: ["ゆーねくすと", "unext", "ゆーねくすと"] },
    { id: "fod", name: "FODプレミアム", group: "レンタル", price: "440円", note: "月額976円 ・ フジテレビ公式", color: "#ff4d7d",
      url: "https://fod.fujitv.co.jp/title/e47a/e47a150001/",
      keys: ["えふおーでぃー", "fod", "ふじてれび", "ふじてれび"] },
    { id: "musicjp", name: "music.jp", group: "レンタル", price: "490円〜", note: "初回30日間無料 ・ ポイント付与あり", color: "#ff8a4c",
      url: "https://music-book.jp/video/title/292G51",
      keys: ["みゅーじっくじぇーぴー", "みゅーじっく", "musicjp", "music"] },
    { id: "jcom", name: "J:COM STREAM", group: "レンタル", price: "1,100円", note: "レンタル／購入 ・ ダウンロード可", color: "#35b6ff",
      url: "https://linkvod.myjcom.jp/video/ep00508997?type=group",
      keys: ["じぇいこむ", "jcom", "じぇいこむすとりーむ"] },
    { id: "appletv", name: "Apple TV", group: "購入", price: "2,600円", note: "購入 ・ ダウンロード可", color: "#d0d0d6",
      url: "https://tv.apple.com/jp/movie/joker-folie-a-deux/umc.cmc.22cryc7ylk2o3bd7jz8hhttbp",
      keys: ["あっぷるてぃーびー", "あっぷる", "appletv", "あっぷるtv"] },
    { id: "tsutaya", name: "TSUTAYA DISCAS", group: "宅配", price: "旧作399円〜／新作630円〜", note: "宅配レンタル（DVD／ブルーレイ）", color: "#ffc43d",
      url: "https://www.discas.net/",
      keys: ["つたや", "つたやでぃすかす", "tsutaya", "discas", "たくはい"] }
  ],

  cast: [
    { role: "アーサー・フレック／ジョーカー", actor: "ホアキン・フェニックス", kana: "ほあきんふぇにっくす" },
    { role: "リー・クインゼル", actor: "レディー・ガガ", kana: "れでぃーがが" },
    { role: "ジャッキー・サリバン", actor: "ブレンダン・グリーソン", kana: "ぶれんだんぐりーそん" },
    { role: "メリーアン・スチュワート", actor: "キャサリン・キーナー", kana: "きゃさりんきーなー" },
    { role: "ソフィー・デュモンド", actor: "ザジー・ビーツ", kana: "ざじーびーつ" },
    { role: "ゲイリー・パドルズ", actor: "リー・ギル", kana: "りーぎる" },
    { role: "ハービー・デント", actor: "ハリー・ローティー", kana: "はりーろーてぃー" },
    { role: "パディ・マイヤーズ", actor: "スティーブ・クーガン", kana: "すてぃーぶくーがん" },
    { role: "リッキー", actor: "ジェイコブ・ロフランド", kana: "じぇいこぶろふらんど" },
    { role: "ルー博士", actor: "ケン・レオン", kana: "けんれおん" },
    { role: "ケーン", actor: "シャロン・ワシントン", kana: "しゃろんわしんとん" },
    { role: "裁判長", actor: "ビル・スミトロビッチ", kana: "びるすみとろびっち" },
    { role: "若い囚人", actor: "コナー・ストーリー", kana: "こなーすとーりー" }
  ],

  staff: [
    { label: "監督", names: ["トッド・フィリップス"], kana: "とっどふぃりっぷす" },
    { label: "脚本", names: ["スコット・シルバー", "トッド・フィリップス"], kana: "すこっとしるばー" },
    { label: "音楽", names: ["ヒドゥル・グドナドッティル"], kana: "ひどぅるぐどなどってぃる" },
    { label: "撮影", names: ["ローレンス・シャー"], kana: "ろーれんすしゃー" },
    { label: "美術", names: ["マーク・フリードバーグ"], kana: "まーくふりーどばーぐ" },
    { label: "衣装", names: ["アリアンヌ・フィリップス"], kana: "ありあんぬふぃりっぷす" },
    { label: "編集", names: ["ジェフ・グロス"], kana: "じぇふぐろす" },
    { label: "音楽監修", names: ["ランドール・ポスター", "ジョージ・ドレイコリアス"], kana: "らんどーるぽすたー" },
    { label: "配給", names: ["ワーナー・ブラザース映画"], kana: "わーなーぶらざーすえいが" }
  ],

  trivia: [
    "タイトルの「フォリ・ア・ドゥ（Folie à deux）」はフランス語で「2人狂い」の意味。ひとりの妄想がもうひとりに感染し、妄想を共有してしまう感応精神病のこと。",
    "前作『ジョーカー』（2019）で第76回ベネチア国際映画祭 金獅子賞、第92回アカデミー賞 主演男優賞に輝いたホアキン・フェニックスとトッド・フィリップス監督が再タッグ。",
    "前作から脚本のスコット・シルバー、撮影のローレンス・シャー、音楽のヒドゥル・グドナドッティルら主要スタッフが続投。",
    "レディー・ガガ演じるリーとの歌声とともに、全編ミュージカル仕立てで描かれる点が大きな話題に。",
    "第81回ベネチア国際映画祭 コンペティション部門に出品。"
  ],

  /* 検索用：ページ内セクション・キーワード */
  sectionIndex: [
    { type: "ページ", label: "予告編・公式映像", sub: "予告編／ファイナル予告／冒頭10分映像", tab: "trailer",
      keys: ["よこくへん", "よこく", "とれーらー", "trailer", "えいぞう", "むりょう", "とうぼう", "冒頭10分"] },
    { type: "ページ", label: "どこで観る？ 公式配信", sub: "見放題・レンタル・購入・宅配レンタル", tab: "watch",
      keys: ["みる", "みたい", "みほうだい", "れんたる", "こうにゅう", "はいしん", "さーびす", "vod", "どこでみる", "かんる"] },
    { type: "ページ", label: "シネマ音響モード", sub: "自動で映画館の音に（EQ・コンプ・残響）", tab: "sound",
      keys: ["しねまおんきょう", "おんきょう", "おと", "こうおん", "しんどう", "さうんど", "sound", "とーほー", "とーほーしねまず", "tohocinemas", "映画館", "えいがかん", "しねま"] },
    { type: "ページ", label: "作品情報・あらすじ", sub: "キャスト／スタッフ／トリビア", tab: "info",
      keys: ["あらすじ", "ものがたり", "すとーりー", "story", "じょうほう", "しんじょうほう", "きゃすと", "すたっふ", "かんとく", "きゃくほん", "おんがく", "みゅーじかる", "うた", "trivia"] },
    { type: "ページ", label: "日本語で検索", sub: "ひらがな・カタカナ・漢字", tab: "search",
      keys: ["けんさく", "さがす", "search", "じまく", "にほんご"] },
    { type: "ページ", label: "日本語字幕で観る", sub: "字幕の切り替え手順", tab: "watch", target: "subtitleGuide",
      keys: ["じまく", "にほんごじまく", "すぶたんく", "subtitle", "字幕", "にほんご"] },
    { type: "ページ", label: "公式サイト・映画.com・Filmarks", sub: "作品の公式情報", tab: "info", target: "infoLinks",
      keys: ["こうしき", "こうしきさいと", "official", "えいがどっとこむ", "ふぃるまーくす", "filmarks"] },
    { type: "キーワード", label: "ミュージカル", sub: "歌とダンスで描かれる続編", tab: "info", target: "trivia",
      keys: ["みゅーじかる", "うた", "かしゅう", "さうんどとらっく", "おんがく", "れでぃーがが"] },
    { type: "キーワード", label: "前作『ジョーカー』(2019)", sub: "第76回ベネチア金獅子賞／アカデミー主演男優賞", tab: "info", target: "trivia",
      keys: ["ぜんさく", "じょーかー2019", "2019", "まえのさくひん"] },
    { type: "キーワード", label: "PG12・138分", sub: "作品データ", tab: "info", target: "infoData",
      keys: ["pg12", "138", "じかん", "上映時間", "じょうえいじかん"] },
    { type: "キーワード", label: "ベネチア国際映画祭", sub: "第81回 コンペティション部門 出品", tab: "info", target: "trivia",
      keys: ["べねちあ", "べねちあこくさいえいがさい", "venice", "こくさいえいがさい", "きんしししょう", "じゅしょう"] }
  ]
};
