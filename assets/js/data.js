/* ==========================================================================
   AI Prompt Pocket — 內容資料
   --------------------------------------------------------------------------
   這個檔案放的是網站「內容」：情境、風格、範例、修改用 prompts、原則。
   想新增一種情境：在 scenarios 陣列裡照著現有格式加一個物件即可，
   不需要修改 app.js。

   build(c) 會拿到一個 c 物件：
     c.need(key)  必填欄位：有填就回傳內容，沒填就回傳【欄位名稱】佔位符
     c.v(key)     選填欄位：回傳內容（沒填是空字串）
     c.on(key)    勾選框：true / false
     c.opt(key)   下拉選單：回傳選項的顯示文字
     c.style      使用者選的風格或文體（物件），c.lang 是 'zh' 或 'en'
   build 回傳一個字串陣列，每一段之間會自動空一行，null 會被略過。
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 組 prompt 用的小工具 ---------- */
  const sec = (title, body) => (body ? `## ${title}\n${body}` : null);
  const list = (arr) => arr.filter(Boolean).map((s) => `- ${s}`).join('\n');
  const numbered = (arr) => arr.filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join('\n');

  function rules(c, extra = []) {
    return sec('規則', list([
      ...extra,
      '不要捏造數據、文獻或引用；需要但我沒有提供的資料，請標示【需補資料】，由我自己查證。',
      c.ask ? '如果以上資訊不足以把這件事做好，請先問我最多 3 個關鍵問題，等我回答後再開始。' : null,
      c.lang === 'en'
        ? '所有產出內容請用英文撰寫（All deliverable content should be in English）；跟我說明或提問時可以用繁體中文。'
        : '請用繁體中文回覆。'
    ]));
  }
  const styleBlock = (c) => (c.style ? sec('視覺風格', `${c.style.name}（${c.style.en}）：${c.style.prompt}`) : null);
  const toneBlock = (c) => (c.style ? sec('文體與語氣', `${c.style.name}：${c.style.prompt}`) : null);

  /* ---------- 視覺風格（簡報、海報、網站共用） ---------- */
  const visualStyles = [
    {
      id: 'editorial', name: '高級暗色編輯', en: 'Dark Editorial',
      desc: '深色背景、襯線大標、大量留白。沉穩而有質感。',
      use: '作品發表、品牌提案、設計相關報告',
      prompt: '深黑或炭灰背景，米白色文字，只使用一個低彩度強調色（例如黃銅色）。大標題用襯線字體、內文用無襯線字體，字級對比強烈。大量留白，每一頁／每一區塊只講一個重點。'
    },
    {
      id: 'minimal', name: '極簡留白', en: 'Minimalist',
      desc: '淺色底、極少元素，讓內容自己說話。',
      use: '觀點分享、讀書心得、個人作品集',
      prompt: '米白或淺灰背景，黑色文字，最多一個強調色。元素數量降到最低，大量留白，靠字級與位置建立層次，不使用裝飾性圖示或滿版圖片背景。'
    },
    {
      id: 'academic', name: '現代學術', en: 'Modern Academic',
      desc: '清楚的標題列與分欄結構，嚴謹好讀。',
      use: '課堂報告、研究成果、論文口試',
      prompt: '白色背景、深藍色標題列，搭配一個輔助色標示重點。結構清楚：標題、重點、圖表、出處各有固定位置。圖表要有標題與資料來源，字體以易讀的無襯線字體為主。'
    },
    {
      id: 'corporate', name: '企業專業', en: 'Corporate Professional',
      desc: '穩重的藍灰色系，結論與數字一目了然。',
      use: '工作會議、提案、業績報告',
      prompt: '淺灰或白色背景，以藍色為主色、灰色為輔。每頁開頭先寫結論（結論先行），重要數字放大顯示，版面整齊對齊，避免花俏的動畫與裝飾。'
    },
    {
      id: 'swiss', name: '瑞士網格', en: 'Swiss Design',
      desc: '巨大的無襯線字、嚴格網格、一抹紅色。',
      use: '設計、建築、需要強烈記憶點的場合',
      prompt: '國際主義（瑞士）平面設計風格：白底、黑字、一個紅色強調色。使用嚴格的網格系統與不對稱版面、超大的無襯線標題、文字靠左對齊，用大小對比與留白建立張力。'
    },
    {
      id: 'data', name: '數據視覺化', en: 'Data Visualization',
      desc: '深藍灰底，讓圖表成為主角。',
      use: '數據分析、問卷結果、業績儀表板',
      prompt: '深藍灰色背景、淺色文字，以圖表作為每頁的主角。每張圖只傳達一個結論，並把結論直接寫成標題（例如「滿意度連續兩季下滑」）。顏色代表的意義在整份內容中保持一致，避免 3D 圖表與過多顏色。'
    },
    {
      id: 'creative', name: '創意實驗', en: 'Creative & Experimental',
      desc: '大膽配色與幾何形狀，有玩心。',
      use: '社團活動、創意提案、行銷宣傳',
      prompt: '大膽但協調的配色（例如珊瑚色搭配米白與深墨綠），使用幾何形狀、不規則排版與有個性的字體。可以打破網格，但標題與重點仍必須清楚易讀。'
    }
  ];

  /* ---------- 文體（書面報告） ---------- */
  const reportTones = [
    { id: 'academic', name: '學術論文', en: 'Academic', desc: '客觀、嚴謹，重視引用與論證。',
      prompt: '使用客觀、嚴謹的學術寫作語氣；每個論點都要有證據或引用支持；避免口語與誇飾；段落結構為「主張 → 證據 → 分析」。' },
    { id: 'class', name: '課堂報告', en: 'Coursework', desc: '清楚易懂，展現理解與思考。',
      prompt: '清楚、有條理的課堂報告語氣；重點是展現對主題的理解與自己的思考，而不只是整理資料；可以適度舉生活中的例子。' },
    { id: 'business', name: '商業提案', en: 'Business', desc: '結論先行，重視成本與效益。',
      prompt: '商業寫作語氣：結論先行，每一節開頭先寫重點；用數字和比較說話；明確寫出建議、成本、風險與下一步。' },
    { id: 'popular', name: '科普大眾', en: 'Popular Science', desc: '沒有背景的人也能看懂。',
      prompt: '科普寫作語氣：假設讀者沒有專業背景；專有名詞第一次出現時要解釋；多用比喻、例子與提問帶出內容，但不犧牲正確性。' },
    { id: 'technical', name: '技術文件', en: 'Technical', desc: '精確、步驟化、可以照著做。',
      prompt: '技術文件語氣：用詞精確且前後一致；步驟以編號列出；寫清楚前提條件、輸入與預期結果；少用形容詞。' }
  ];

  /* ---------- 語氣（講稿） ---------- */
  const scriptTones = [
    { id: 'formal', name: '正式學術', en: 'Formal', desc: '穩重精準，適合研討會與口試。',
      prompt: '正式而精準的口語，適合學術場合；用詞專業，但句子要短，避免念稿感。' },
    { id: 'friendly', name: '輕鬆分享', en: 'Conversational', desc: '像跟朋友聊天，親切自然。',
      prompt: '輕鬆親切的口語，像在跟朋友分享；可以有小幽默和提問互動，但不偏離重點。' },
    { id: 'persuasive', name: '說服提案', en: 'Persuasive', desc: '有張力，推動聽眾做決定。',
      prompt: '有說服力的提案語氣：開場點出問題的急迫性，中段用證據建立信心，結尾提出明確的請求或行動。' },
    { id: 'teaching', name: '教學解說', en: 'Instructional', desc: '一步步帶領，確保大家跟上。',
      prompt: '教學解說語氣：先說明要學什麼，再一步步解釋，適時用「換句話說」「舉例來說」確認聽眾跟上，最後做重點回顧。' }
  ];

  /* ======================================================================
     情境
     ====================================================================== */
  const scenarios = [
    /* ------------------------------------------------------------ 簡報 */
    {
      id: 'slides', no: '01', name: '簡報', en: 'Presentations', art: 'slide',
      tagline: '從零規劃整份簡報：逐頁標題、重點、視覺建議與講者備註。',
      note: 'AI 擅長規劃內容、結構和文字。實際的版面與美感，仍需要你在簡報軟體裡完成。',
      styleMode: 'visual', defaultStyle: 'academic',
      fields: [
        { key: 'topic', label: '主題', required: true, placeholder: '例：生成式 AI 對大學生寫作業方式的影響' },
        { key: 'context', label: '場合與背景', required: true, type: 'textarea', rows: 3,
          placeholder: '例：通識課期末分組報告／部門月會，需要爭取預算',
          hint: '這是什麼場合？為什麼要做這份簡報？' },
        { key: 'audience', label: '聽眾', required: true, type: 'textarea', rows: 2,
          placeholder: '例：各科系大學生，用過 ChatGPT 但沒有研究背景',
          hint: '越具體越好：「資工系大二、沒修過機器學習」比「同學」有用得多。' },
        { key: 'goal', label: '聽完之後，希望聽眾…', placeholder: '例：記住我們提出的 3 個原則',
          hint: '記住什麼、相信什麼，或做出什麼決定。' },
        { key: 'length', label: '時間與頁數', placeholder: '例：15 分鐘，約 12 頁' },
        { key: 'material', label: '已有的素材', type: 'textarea', rows: 5,
          placeholder: '貼上你的筆記、數據、大綱或研究結果',
          hint: '沒有也沒關係，AI 會先幫你規劃；但有素材時，成果會好很多。' },
        { key: 'constraints', label: '其他要求', type: 'textarea', rows: 2,
          placeholder: '例：一定要有研究方法頁；結論要提出具體建議' },
        { key: 'tool', label: '製作工具', type: 'select', default: 'ppt',
          options: [['ppt', 'PowerPoint'], ['gslides', 'Google 簡報'], ['canva', 'Canva'], ['keynote', 'Keynote'], ['none', '還沒決定']] },
        { key: 'notes', label: '每頁附上講者備註', type: 'check', default: true }
      ],
      build(c) {
        return [
          '你是一位專業的簡報顧問，擅長把複雜的內容整理成清楚、有說服力的簡報。請根據以下資訊，幫我規劃一份完整的簡報。',
          sec('主題', c.need('topic')),
          sec('場合與背景', c.need('context')),
          sec('聽眾', c.need('audience')),
          sec('目標', c.v('goal') && `聽完簡報後，我希望聽眾${c.v('goal')}`),
          sec('長度', c.v('length')),
          sec('我已有的素材', c.v('material')),
          styleBlock(c),
          sec('輸出格式',
            '請以「逐頁」方式輸出，每一頁包含：\n' + numbered([
              '頁面標題：用一句話寫出這一頁的結論，而不只是名詞（例如「七成學生每週都用 AI」，而不是「使用頻率」）',
              '頁面內容：最多 3 個重點，每點不超過 20 個字',
              '視覺建議：建議使用的圖表、圖片或版面配置',
              c.on('notes') ? '講者備註：這一頁要口頭補充的內容' : null
            ]) +
            '\n\n全部頁面完成後，另外列出聽眾最可能提出的 3 個問題，以及回答建議。' +
            (c.v('tool') !== 'none' ? `\n我會用 ${c.opt('tool')} 製作，請讓版面建議能在這個工具裡實際做出來。` : '')
          ),
          sec('其他要求', c.v('constraints')),
          rules(c, ['整份簡報要有清楚的故事線：開場（為什麼重要）→ 主體 → 結論（聽眾要帶走什麼）。'])
        ];
      },
      examples: {
        student: {
          style: 'academic',
          values: {
            topic: '生成式 AI 對大學生寫作業方式的影響',
            context: '通識課「科技與社會」期末分組報告。我們這組 4 個人，要上台報告研究成果，老師會依內容與台風評分。',
            audience: '修這門課的大一到大四同學（各科系都有）和授課老師。大部分人都用過 ChatGPT，但沒有研究背景。',
            goal: '理解 AI 不只是「抄答案」的工具，並記住我們提出的 3 個合理使用 AI 的原則',
            length: '15 分鐘，約 12–14 頁',
            material: '我們做了 120 份線上問卷：\n- 68% 的人每週至少用一次 AI 寫作業\n- 最常見用途：整理資料（52%）、潤飾文字（41%）\n- 23% 表示曾經直接繳交 AI 產生的內容\n另外訪談了 2 位老師，他們最擔心的是學生失去思考的過程。',
            constraints: '一定要有「研究方法」一頁；結論要提出具體建議；每頁文字不要太多。',
            tool: 'canva', notes: true
          }
        },
        work: {
          style: 'corporate',
          values: {
            topic: '第三季客服滿意度下滑的原因與改善計畫',
            context: '每月部門會議，向處長和其他組長報告，需要爭取兩個改善方案的預算。',
            audience: '處長與 5 位組長。熟悉公司業務，但不熟客服系統的細節；時間有限，只想看重點與決策選項。',
            goal: '同意試行「AI 自動分流」與「週末輪值」兩個方案，並核准約 60 萬元預算',
            length: '10 分鐘，8 頁以內',
            material: '- Q3 滿意度 78%（Q2 為 86%）\n- 平均等待時間從 2.1 分鐘上升到 5.4 分鐘\n- 客訴前三名：等太久（45%）、問題被轉接多次（30%）、週末沒人回應（15%）',
            constraints: '第一頁就要講結論；每個方案都要寫出成本、預期效果與風險。',
            tool: 'ppt', notes: true
          }
        }
      },
      followups: [
        { title: '拆頁', text: '第【X】頁資訊太多了。請把它拆成兩頁，或刪到只剩一個重點，並告訴我你刪掉了什麼。' },
        { title: '數據變圖表', text: '請把第【X】頁的數據改成一張圖表：告訴我用哪一種圖、橫軸與縱軸各是什麼，以及標題要怎麼寫成一句結論。' },
        { title: '從聽眾角度檢查', text: '請用聽眾的角度看完整份簡報：哪 2 頁最可能讓人分心或聽不懂？請說明原因並提出修改方式。' }
      ]
    },

    /* ------------------------------------------------------------ 講稿 */
    {
      id: 'script', no: '04', name: '口頭報告講稿', en: 'Speech Script', art: 'script',
      tagline: '把簡報變成可以直接上台講的逐字稿，含時間配置與 Q&A。',
      note: '講稿寫好後，一定要自己大聲念過一次並計時。AI 估算的秒數只是參考。',
      styleMode: 'tone', styles: scriptTones, styleLabel: '語氣', defaultStyle: 'friendly',
      fields: [
        { key: 'topic', label: '主題', required: true, placeholder: '例：問卷結果分析' },
        { key: 'audience', label: '聽眾', required: true, type: 'textarea', rows: 2,
          placeholder: '例：通識課同學與老師，沒有統計背景',
          hint: '聽眾決定了用詞深淺與要解釋多少背景。' },
        { key: 'duration', label: '時間長度', required: true, placeholder: '例：我負責其中 4 分鐘' },
        { key: 'outline', label: '簡報大綱或每頁重點', type: 'textarea', rows: 6,
          placeholder: '第 1 頁：…\n第 2 頁：…',
          hint: '有簡報的話，把每頁的標題和重點貼上來，講稿會跟頁面對齊。' },
        { key: 'speaker', label: '關於你自己', type: 'textarea', rows: 2,
          placeholder: '例：我上台容易緊張，希望句子短、好記',
          hint: 'AI 不知道你的說話習慣。容易緊張、講太快、不擅長即興，都可以寫。' },
        { key: 'constraints', label: '其他要求', type: 'textarea', rows: 2, placeholder: '例：開場要和上一位組員自然銜接' },
        { key: 'qa', label: '附上 Q&A 準備與可刪減段落', type: 'check', default: true }
      ],
      build(c) {
        const pace = c.lang === 'en' ? '英文每分鐘約 130 個字' : '中文每分鐘約 220 字';
        return [
          '你是一位專業的演講教練與講稿撰寫者，擅長寫出自然、好記、適合上台說的講稿。請根據以下資訊，幫我寫一份口頭報告的逐字講稿。',
          sec('主題', c.need('topic')),
          sec('聽眾', c.need('audience')),
          sec('時間長度', c.need('duration')),
          sec('簡報大綱', c.v('outline')),
          sec('關於講者（我）', c.v('speaker')),
          toneBlock(c),
          sec('輸出格式',
            '請寫一份可以直接上台講的逐字講稿：\n' + list([
              c.v('outline') ? '依照簡報頁面分段，每段開頭標示【第 X 頁｜約 N 秒】' : '依內容分段，每段開頭標示【段落名稱｜約 N 秒】',
              '用說話的方式寫：句子短、少用書面語，一句話盡量不超過 25 個字',
              '開場在 30 秒內抓住注意力（可以用提問、數據或小故事）',
              '段落之間要有清楚的轉場句',
              '用（停頓）標示需要停下來的地方，用 **粗體** 標示需要加重語氣的詞',
              '結尾回到核心訊息，讓聽眾知道要帶走什麼',
              `總長度依${pace}估算，貼合指定的時間`
            ]) +
            (c.on('qa') ? '\n\n講稿之後另外附上：\n' + numbered([
              '聽眾可能提出的 3 個問題，以及簡短的回答',
              '如果時間不夠，可以優先刪除的段落'
            ]) : '')
          ),
          sec('其他要求', c.v('constraints')),
          rules(c)
        ];
      },
      examples: {
        student: {
          style: 'friendly',
          values: {
            topic: '生成式 AI 對大學生寫作業方式的影響：問卷結果',
            audience: '通識課「科技與社會」的同學與老師，各科系都有，沒有統計背景。',
            duration: '我負責其中 4 分鐘（第 5–8 頁）',
            outline: '第 5 頁：問卷基本資料（120 份，各年級分布）\n第 6 頁：使用頻率——68% 每週至少用一次\n第 7 頁：主要用途——整理資料 52%、潤飾文字 41%\n第 8 頁：23% 曾直接繳交 AI 內容，帶出下一位組員要講的問題',
            speaker: '我上台容易緊張，希望句子短、好記，而且每頁之間有明確的轉場句。',
            constraints: '最後一句要自然地把麥克風交給下一位組員（他負責講「老師的擔憂」）。',
            qa: true
          }
        },
        work: {
          style: 'teaching',
          values: {
            topic: '新版會員制度上線說明',
            audience: '全台門市店長，約 40 人，透過線上會議參加。熟悉現行制度，但對新系統完全陌生。',
            duration: '6 分鐘',
            outline: '第 1 頁：為什麼要改——舊制度的 3 個問題\n第 2 頁：新制度重點——點數改為消費 100 元得 1 點\n第 3 頁：店長要做的 3 件事（上線前一週）\n第 4 頁：常見問題與聯絡窗口',
            speaker: '我是行銷部專員，第一次對這麼多店長報告，希望聽起來專業但親切。',
            constraints: '要預先回應「會不會增加門市工作量」這個疑慮。',
            qa: true
          }
        }
      },
      followups: [
        { title: '縮短', text: '請把整份講稿縮短 20%，優先刪掉不影響理解的句子，並標出你刪了哪些地方。' },
        { title: '三種開場', text: '請幫我寫 3 種不同的開場白：提問式、數據式、故事式，每種不超過 30 秒。' },
        { title: '提詞小卡', text: '請把講稿整理成可以印在提詞小卡上的重點，每頁不超過 3 行關鍵字。' }
      ]
    },

    /* ------------------------------------------------------------ 海報 */
    {
      id: 'poster', no: '02', name: '專題海報', en: 'Posters', art: 'poster',
      tagline: '標題、版面分區、每一塊的文字、配色與字體，一次規劃好。',
      note: 'AI 給的是內容與版面規劃，不是成品圖檔。請拿著這份規劃到 PowerPoint、Canva 或 Illustrator 裡製作。',
      styleMode: 'visual', defaultStyle: 'swiss',
      fields: [
        { key: 'topic', label: '主題', required: true, placeholder: '例：利用深度學習辨識校園常見鳥類' },
        { key: 'context', label: '場合', required: true, type: 'textarea', rows: 2,
          placeholder: '例：系上專題成果展，海報貼在走廊，評審會逐一停下來聽講解',
          hint: '海報是貼著給人路過看，還是旁邊有人講解？這會決定字要多少。' },
        { key: 'audience', label: '觀眾', required: true, type: 'textarea', rows: 2,
          placeholder: '例：評審老師（資工背景），以及來參觀的學弟妹與家長' },
        { key: 'size', label: '尺寸', type: 'select', default: 'a0p',
          options: [['a0p', 'A0 直式（841 × 1189 mm）'], ['a1p', 'A1 直式（594 × 841 mm）'], ['a1l', 'A1 橫式（841 × 594 mm）'], ['a2p', 'A2 直式（420 × 594 mm）'], ['rule', '依主辦單位規定']] },
        { key: 'keymsg', label: '一句話核心訊息', placeholder: '例：只要 3,000 張照片，就能讓模型以 92% 準確率辨識 15 種鳥',
          hint: '觀眾路過 5 秒，最該記住的那一句話。想不出來的話，就是內容還需要聚焦。' },
        { key: 'content', label: '內容素材', type: 'textarea', rows: 6,
          placeholder: '貼上研究動機、方法、結果、結論…越完整越好',
          hint: 'AI 會幫你刪減與分區；給它完整的素材，比只給標題好得多。' },
        { key: 'tool', label: '製作工具', type: 'select', default: 'ppt',
          options: [['ppt', 'PowerPoint'], ['canva', 'Canva'], ['ai', 'Illustrator'], ['figma', 'Figma'], ['none', '還沒決定']] },
        { key: 'constraints', label: '其他要求', type: 'textarea', rows: 2, placeholder: '例：需放學校與實驗室 logo；要有 QR code 連到 demo' }
      ],
      build(c) {
        return [
          '你是一位資深的平面設計師兼科學傳播者，擅長把研究或專案內容整理成一眼就能看懂的海報。請根據以下資訊，幫我規劃一張海報。',
          sec('主題', c.need('topic')),
          sec('場合', c.need('context')),
          sec('觀眾', c.need('audience')),
          sec('尺寸', c.opt('size')),
          sec('核心訊息', c.v('keymsg')),
          sec('內容素材', c.v('content')),
          styleBlock(c),
          sec('輸出格式', '請依序提供：\n' + numbered([
            '主標題與副標題：提供 3 組選項，主標題不超過 15 個字',
            '版面規劃：分成哪些區塊、每個區塊的位置與大小比例。請用文字畫出簡單的版面示意圖',
            '每個區塊的完整文字：精簡到站在 1.5 公尺外也能讀懂，每個區塊不超過 80 個字',
            '圖表與圖片建議：哪些內容適合畫成圖、用哪一種圖',
            '配色與字體：符合指定風格，提供色碼（HEX）與建議字級（標題／小標／內文）',
            c.v('tool') !== 'none' ? `製作提示：在 ${c.opt('tool')} 裡實際製作時的步驟重點` : null
          ])),
          sec('其他要求', c.v('constraints')),
          rules(c, ['最高原則：讓路過的人在 5 秒內看懂這張海報的重點。資訊太多時請大膽刪減，並告訴我刪了什麼。'])
        ];
      },
      examples: {
        student: {
          style: 'swiss',
          values: {
            topic: '利用深度學習辨識校園常見鳥類',
            context: '資工系大學部專題成果展。海報貼在系館走廊，評審老師會逐一停下來聽 3 分鐘講解，其他時間是參觀者自己看。',
            audience: '評審老師（資工背景），以及來參觀的學弟妹與家長（非專業）。',
            size: 'a0p',
            keymsg: '只要 3,000 張自己拍的照片，就能讓模型以 92% 準確率辨識校園 15 種常見鳥類。',
            content: '動機：校園生態調查靠人工辨識鳥種，很花時間。\n方法：收集 3,000 張照片、使用 ResNet-50 遷移學習、資料擴增。\n結果：準確率 92%，最容易混淆的是麻雀與斑文鳥。\n應用：做成 LINE 聊天機器人，拍照就能辨識。\n未來：加入鳥鳴聲辨識。',
            tool: 'ppt',
            constraints: '需要放學校與實驗室 logo；右下角放 QR code 連到 LINE 機器人。'
          }
        },
        work: {
          style: 'minimal',
          values: {
            topic: '公司年度「無紙化」推廣活動',
            context: '貼在公司各樓層電梯口與茶水間，沒有人講解，大家只會邊等電梯邊看幾秒。',
            audience: '全體員工約 300 人，從工程師到行政人員都有。',
            size: 'a1p',
            keymsg: '每人每天少印 5 張紙，一年就能省下 45 萬張。',
            content: '活動期間：3/1–5/31\n參加方式：改用電子簽核系統，每月抽出 10 位送咖啡券\n背景：去年全公司用紙約 120 萬張\nQR code：連到電子簽核教學頁',
            tool: 'canva',
            constraints: '不要有說教感；要讓人覺得輕鬆、容易做到。'
          }
        }
      },
      followups: [
        { title: '遠距離測試', text: '假設我站在海報 2 公尺外：哪些區塊的字太多？請把它們刪到剩一半，並保留最重要的資訊。' },
        { title: '結果變成圖', text: '請把「結果」區塊改成一張圖表的設計說明：用什麼圖、標示哪些數字、標題怎麼寫。' },
        { title: '更吸睛的標題', text: '請再給我 5 個更吸睛的主標題，但不能誇大或扭曲內容。' }
      ]
    },

    /* ------------------------------------------------------------ 書面報告 */
    {
      id: 'report', no: '03', name: '書面報告', en: 'Written Reports', art: 'doc',
      tagline: '依你所在的階段：規劃大綱、撰寫初稿，或修改草稿。',
      note: 'AI 很容易「編造」看起來很真的文獻與數據。報告中的每一筆引用，都請自己查證原始出處；也請先確認課程或公司對使用 AI 的規定。',
      styleMode: 'tone', styles: reportTones, styleLabel: '文體', defaultStyle: 'class',
      fields: [
        { key: 'stage', label: '你現在在哪個階段？', type: 'select', default: 'outline',
          options: [['outline', '從零開始：先規劃大綱'], ['draft', '已有大綱：撰寫初稿'], ['revise', '已有草稿：幫我修改']],
          hint: '一次只做一個階段，品質會比「直接寫完整篇」好很多。' },
        { key: 'topic', label: '主題', required: true, placeholder: '例：台灣大學生的睡眠不足與學業表現' },
        { key: 'type', label: '報告類型與場合', required: true, placeholder: '例：心理學導論期末報告／給總經理的內部評估報告' },
        { key: 'reader', label: '讀者', required: true, type: 'textarea', rows: 2,
          placeholder: '例：授課老師與助教，會依論證完整度和引用品質評分',
          hint: '誰會讀？他們最在意什麼？' },
        { key: 'length', label: '長度', placeholder: '例：3,000–4,000 字' },
        { key: 'requirements', label: '格式規定', type: 'textarea', rows: 2,
          placeholder: '例：APA 第 7 版；需包含摘要、文獻回顧、討論、結論' },
        { key: 'material', label: '素材／大綱／草稿', type: 'textarea', rows: 7,
          placeholder: '依你選的階段，貼上筆記與資料、大綱，或整份草稿',
          hint: '「已有大綱」與「已有草稿」階段，這一欄是必填。' },
        { key: 'constraints', label: '其他要求', type: 'textarea', rows: 2, placeholder: '例：要加入我自己的觀察與反思' }
      ],
      build(c) {
        const stage = c.v('stage');
        const matTitle = { outline: '我目前的資料與想法', draft: '大綱與素材', revise: '我的草稿' }[stage];
        const material = stage === 'outline' ? c.v('material') : c.need('material');
        const task = {
          outline: '請先幫我規劃一份詳細的大綱，不要直接寫全文：\n' + numbered([
            '每一章節的標題',
            '每一節要回答的核心問題（一句話）',
            '每一節建議的字數分配',
            '每一節需要的證據或資料類型，以及可以去哪裡找'
          ]) + '\n\n最後，指出這個主題最容易寫得空泛的地方，並建議如何避免。等我確認大綱之後，再開始撰寫。',
          draft: '請依照我提供的大綱撰寫初稿：\n' + list([
            '每一節的第一句就寫出該節的重點',
            '論點與證據要互相對應，不要只有結論沒有理由',
            '字數依照指定長度分配',
            '完成後列出：你做了哪些假設、哪些地方需要我補充資料'
          ]),
          revise: '請依序：\n' + numbered([
            '先指出最重要的 3–5 個問題（結構、論證、清楚度、語氣），依嚴重程度排序',
            '再提供修改後的完整版本',
            '最後用列表說明主要改了什麼、為什麼這樣改'
          ]) + '\n\n請保留我原本的觀點與寫作風格，不要改成你自己的立場。'
        }[stage];
        const role = stage === 'revise'
          ? '你是一位嚴格但友善的寫作指導老師，擅長找出文章的問題並具體改善。請幫我修改一份書面報告。'
          : '你是一位經驗豐富的寫作指導老師，擅長規劃結構清楚、論證扎實的報告。請根據以下資訊，幫我完成一份書面報告。';
        return [
          role,
          sec('主題', c.need('topic')),
          sec('報告類型與場合', c.need('type')),
          sec('讀者', c.need('reader')),
          sec('長度', c.v('length')),
          sec('格式規定', c.v('requirements')),
          sec(matTitle, material),
          toneBlock(c),
          sec('這次的任務', task),
          sec('其他要求', c.v('constraints')),
          rules(c, ['需要引用文獻時，不要自己編造作者、年份或篇名；請標示【需補引用：建議搜尋關鍵字】，由我自己查找。'])
        ];
      },
      examples: {
        student: {
          style: 'academic',
          values: {
            stage: 'outline',
            topic: '台灣大學生的睡眠不足與學業表現',
            type: '「心理學導論」期末書面報告',
            reader: '授課老師與助教，會依論證完整度與引用品質評分。',
            length: '3,000–4,000 字',
            requirements: 'APA 第 7 版引用格式；需包含摘要、文獻回顧、討論、結論。',
            material: '我目前讀過的資料重點：\n1. 睡眠與記憶鞏固有關\n2. 有研究指出大學生平均睡眠時間偏短\n3. 我在班上做了小調查：30 人中有 21 人每週至少 3 天睡不到 6 小時',
            constraints: '希望在討論中加入對大學生作息的具體建議。'
          }
        },
        work: {
          style: 'business',
          values: {
            stage: 'draft',
            topic: '導入混合辦公制度的評估',
            type: '給總經理的內部評估報告',
            reader: '總經理與人資主管。重視成本與風險，閱讀時間有限。',
            length: 'A4 5 頁以內',
            requirements: '開頭要有一頁「執行摘要」；至少比較 3 種方案。',
            material: '大綱：\n1. 執行摘要\n2. 現況與員工需求\n3. 方案比較：全進辦公室／每週 2 天遠距／完全彈性\n4. 風險與因應\n5. 建議與導入時程\n\n資料：員工問卷 72% 希望每週至少 2 天遠距；辦公室租金每月 85 萬元，座位使用率約 60%。',
            constraints: '建議要明確，不要每個方案都說「各有優缺點」就結束。'
          }
        }
      },
      followups: [
        { title: '一節一節寫', text: '大綱沒問題。請先寫第【2】節，寫完就停下來，等我確認後再寫下一節。' },
        { title: '論證檢查', text: '請檢查全文的論證：每個結論是否都有證據支持？列出支持不足的段落，並建議補充什麼樣的證據。' },
        { title: '引用清單', text: '請列出全文所有需要引用文獻的地方，並為每一處建議 2–3 組搜尋關鍵字。不要自己編造文獻。' }
      ]
    },

    /* ------------------------------------------------------------ 網站 */
    {
      id: 'website', no: '05', name: '網站', en: 'Websites', art: 'web',
      tagline: '先規劃架構與文案，再產生程式碼或建置步驟。',
      note: '建議先選「規劃架構與文案」，確認方向後，再用同一段對話請 AI 產生程式碼。一次就要整個網站，最容易失控。',
      styleMode: 'visual', defaultStyle: 'minimal',
      fields: [
        { key: 'stage', label: '你現在在哪個階段？', type: 'select', default: 'plan',
          options: [['plan', '先規劃架構與文案'], ['build', '直接開始製作']] },
        { key: 'name', label: '網站名稱或主題', required: true, placeholder: '例：我的個人作品集' },
        { key: 'purpose', label: '網站目的', required: true, type: 'textarea', rows: 2,
          placeholder: '例：申請研究所和實習時，放在履歷上',
          hint: '訪客看完網站後，你希望他做什麼？聯絡你、報名、購買、記住你？' },
        { key: 'audience', label: '訪客是誰', required: true, type: 'textarea', rows: 2,
          placeholder: '例：教授與面試官，大概只會花 1–2 分鐘瀏覽' },
        { key: 'pages', label: '需要的頁面或區塊', type: 'textarea', rows: 3, placeholder: '例：首頁、作品、經歷、聯絡方式' },
        { key: 'content', label: '內容素材', type: 'textarea', rows: 5, placeholder: '貼上自我介紹、產品說明、活動資訊等' },
        { key: 'tech', label: '製作方式', type: 'select', default: 'html',
          options: [['html', '純 HTML／CSS／JavaScript（可直接放上 GitHub Pages）'], ['react', 'React'], ['nocode', '不寫程式的建站工具（Wix、Webflow、Notion 等）'], ['ai', '請 AI 建議']] },
        { key: 'constraints', label: '其他要求', type: 'textarea', rows: 2, placeholder: '例：手機要好讀；不要用需要付費的服務' }
      ],
      build(c) {
        const tech = c.v('tech');
        const techName = c.opt('tech');
        const plan = '請先規劃，不要直接寫程式碼：\n' + numbered([
          '網站地圖：有哪些頁面，以及頁面之間的關係',
          '每一頁由上到下的區塊安排，以及每個區塊的完整文案',
          '主要的使用流程：訪客從進入網站到完成目標的步驟',
          '設計規範：色彩（HEX 色碼）、字體與字級、間距、按鈕與卡片樣式，需符合指定風格',
          '手機版的版面調整重點'
        ]) + (tech === 'ai'
          ? '\n\n最後，建議最適合這個網站的製作工具或技術，並說明理由。'
          : `\n\n最後，說明用「${techName}」製作時的實作步驟。`);
        const build = '請直接開始製作：\n' + list([
          tech === 'nocode'
            ? '提供在建站工具裡逐步建置的操作說明，包含每個區塊要放的文案'
            : '產生完整、可以直接執行的程式碼，並清楚標示每個檔案的名稱與路徑',
          tech !== 'nocode' ? '所有顏色、字級、間距集中定義（例如 CSS 變數），方便我之後修改' : null,
          '需支援手機、平板與桌機（響應式設計），並注意無障礙設計（語意化標籤、圖片替代文字、足夠的顏色對比）',
          '不要使用需要付費或註冊的服務',
          tech !== 'nocode' ? '最後說明如何在自己的電腦上預覽，以及如何部署上線' : null
        ]) + (tech === 'ai' ? '\n\n製作方式請由你選擇最適合的，並說明理由。' : `\n\n製作方式：${techName}`);
        return [
          '你是一位資深的網頁設計師兼前端工程師，重視清楚的資訊架構、好讀的文案與一致的視覺設計。請根據以下資訊，幫我製作網站。',
          sec('網站名稱或主題', c.need('name')),
          sec('網站目的', c.need('purpose')),
          sec('訪客', c.need('audience')),
          sec('需要的頁面或區塊', c.v('pages')),
          sec('內容素材', c.v('content')),
          styleBlock(c),
          sec('這次的任務', c.v('stage') === 'plan' ? plan : build),
          sec('其他要求', c.v('constraints')),
          rules(c)
        ];
      },
      examples: {
        student: {
          style: 'minimal',
          values: {
            stage: 'plan',
            name: '個人作品集網站',
            purpose: '申請研究所和實習時放在履歷上，讓教授與面試官快速了解我的能力，並願意聯絡我。',
            audience: '教授與企業面試官，大概只會花 1–2 分鐘快速瀏覽，可能用手機也可能用電腦。',
            pages: '首頁（一句話自我介紹）、專題作品（3 個）、經歷、聯絡方式',
            content: '我是資管系大四，專長是資料分析與 UI 設計。\n作品：校園鳥類辨識 App、課程評價網站、咖啡店銷售儀表板。',
            tech: 'html',
            constraints: '要能放在 GitHub Pages；手機也要好讀；載入要快。'
          }
        },
        work: {
          style: 'creative',
          values: {
            stage: 'plan',
            name: '「好日咖啡」新分店開幕活動頁',
            purpose: '宣傳新分店開幕，引導顧客領取開幕優惠券。',
            audience: '附近的上班族與學生，大多從 Instagram 用手機點進來。',
            pages: '單一頁面：主視覺、開幕優惠、菜單亮點、地圖與營業時間、領券按鈕',
            content: '開幕日 4/12，前 3 天全品項 8 折。\n招牌：燕麥拿鐵、手工肉桂捲。\n營業時間 7:30–19:00。',
            tech: 'nocode',
            constraints: '領券按鈕要一直看得到；整頁滑完不超過 30 秒。'
          }
        }
      },
      followups: [
        { title: '開始做首頁', text: '規劃沒問題。請依照這份規劃，先產生首頁的完整程式碼，其他頁面先不用做。' },
        { title: '手機版檢查', text: '請檢查手機版：在 375px 寬的螢幕上，哪些區塊會太擠或太難點？請提出修改方式。' },
        { title: '文案精簡', text: '請把所有文案改得更精簡：每段不超過 2 行，按鈕文字不超過 6 個字。' }
      ]
    }
  ];

  /* ======================================================================
     修改用 prompts：貼給 AI 之後，來回修改用
     ====================================================================== */
  const refine = [
    {
      group: '批評與檢查', en: 'Critique',
      intro: '在改之前，先讓 AI 告訴你問題在哪。',
      items: [
        { title: '嚴格評審', when: '想知道作品最大的弱點',
          text: '請扮演【評審的身分，例如：這門課的教授／投資人／主管】，用嚴格的標準評論上面的內容。列出最嚴重的 3 個問題，依重要性排序，每個問題都說明：問題在哪、為什麼是問題、具體怎麼改。先不要改寫全文。' },
        { title: '模擬尖銳提問', when: '上台前，準備 Q&A',
          text: '請找出上面內容中論證最薄弱、最容易被質疑的地方，並模擬聽眾可能提出的 5 個尖銳問題，每個問題附上建議的回答方向。' },
        { title: '事實檢查', when: '內容裡有數字、引用或史實',
          text: '請逐一列出上面內容中所有的事實陳述、數字與引用，標示你對每一項的把握程度（高／中／低），以及我應該去哪裡查證。不確定的請直接說不確定，不要猜。' }
      ]
    },
    {
      group: '調整長度與結構', en: 'Length & Structure',
      intro: '太長、太短、順序不對時。',
      items: [
        { title: '濃縮一半', when: '超過字數或時間',
          text: '請把上面的內容濃縮到原本的一半（約【字數】字），保留核心論點，刪掉重複與次要的細節。最後列出你刪掉了哪些內容。' },
        { title: '補充單薄的段落', when: '某一段讀起來很空',
          text: '【第 X 段／第 X 頁】寫得太單薄。請補充：一個具體的例子、一個支持的論據，以及它和前後段的連結。其他部分不要動。' },
        { title: '重新安排順序', when: '內容都對，但讀起來不順',
          text: '請重新安排上面內容的順序，讓邏輯更順暢。先給我新的大綱，並說明每個調整的理由；等我同意之後再改寫。' }
      ]
    },
    {
      group: '換對象、語氣與格式', en: 'Audience, Tone & Format',
      intro: '同樣的內容，換一種說法給不同的人。',
      items: [
        { title: '給外行人看', when: '聽眾或讀者沒有專業背景',
          text: '請把上面的內容改寫成【對象，例如：完全沒有相關背景的高中生】也看得懂的版本：專有名詞第一次出現時要解釋，多用比喻與例子，但不要犧牲正確性。' },
        { title: '換語氣', when: '太生硬、太隨便或不夠有說服力',
          text: '請把語氣改成【更正式／更口語／更有說服力】，內容與結構保持不變。' },
        { title: '轉換成另一種格式', when: '報告要變簡報、簡報要變海報',
          text: '請把上面的【書面報告】轉換成【10 頁簡報的逐頁大綱／一張海報的內容規劃／3 分鐘的講稿】，保留最重要的資訊，並依新格式的特性刪減。' }
      ]
    },
    {
      group: '來回修改的技巧', en: 'Iteration',
      intro: '讓 AI 照你的意思改，而不是整篇重寫。',
      items: [
        { title: '只改指定的部分', when: 'AI 一改就整篇都變了',
          text: '只修改【第 3 頁／第二段】，其他部分完全保持不變。修改重點：【說明你想要的改變】。' },
        { title: '給我多個版本', when: '標題、開場白想不出來',
          text: '針對【標題／開場白／結語】，給我 5 個風格明顯不同的版本，並說明每個版本適合什麼情境。' },
        { title: '先問再做', when: '任務複雜，怕 AI 誤解',
          text: '在動手之前，先問我 3 個你認為最能幫你把這件事做好的問題。等我回答後再開始。' },
        { title: '整理我的要求', when: '對話很長，AI 開始忘記前面的要求',
          text: '請根據我們目前的對話，整理一份「我的偏好與要求」清單。之後的每一次修改，都要先對照這份清單。' }
      ]
    }
  ];

  /* ======================================================================
     原則
     ====================================================================== */
  const principles = [
    { no: '01', name: '給背景', en: 'Context',
      why: 'AI 不知道你在哪門課、哪個會議、為了什麼而做。背景越完整，它越不需要猜。',
      bad: '幫我做一份 AI 的簡報。',
      good: '這是通識課的期末分組報告，主題是生成式 AI 對寫作業的影響。我們做了 120 份問卷，要在 15 分鐘內報告結果。' },
    { no: '02', name: '講清楚對象', en: 'Audience',
      why: '同一個主題，講給教授和講給高中生，是完全不同的內容。對象決定了深淺、用詞和舉例。',
      bad: '給同學看的。',
      good: '聽眾是各科系的大學生，大多用過 ChatGPT，但沒有研究或統計背景。' },
    { no: '03', name: '指定格式', en: 'Format',
      why: '你沒說要什麼形狀，AI 就會給你一大段文字。直接告訴它你要的結構。',
      bad: '幫我寫大綱。',
      good: '請逐頁輸出：一句話標題、最多 3 個重點、視覺建議、講者備註。' },
    { no: '04', name: '設定限制', en: 'Constraints',
      why: '時間、篇幅、規定、不能做的事。限制不是綁手綁腳，而是讓結果能直接拿來用。',
      bad: '不要太長。',
      good: '15 分鐘、不超過 14 頁；不要捏造數據，缺資料的地方標示【需補資料】。' },
    { no: '05', name: '來回修改', en: 'Iterate',
      why: '第一版從來不是終點。具體指出哪裡不好、只改需要改的部分，比整個重來有效得多。',
      bad: '再改好一點。',
      good: '第 3 頁資訊太多，請拆成兩頁；其他頁面保持不變。' }
  ];

  const cautions = [
    { title: '查證每一個事實', text: 'AI 會自信地寫出不存在的文獻、數據與引言。凡是要交出去的事實與引用，都要回到原始出處確認。' },
    { title: '不要貼上機密與個資', text: '公司內部資料、未公開的研究、他人的個人資料，貼進 AI 之前請先想清楚，或先去識別化。' },
    { title: '遵守使用規範', text: '許多課程與公司對使用 AI 有規定，有些要求註明使用方式。動手之前先確認。' },
    { title: '保留你自己的判斷', text: 'AI 是很好的助手，但最後的觀點、取捨與品質，是你的責任，也是你的價值所在。' }
  ];

  scenarios.sort((a, b) => a.no.localeCompare(b.no)); // 依編號排序（分頁與首頁順序）
  window.APP_DATA = { visualStyles, scenarios, refine, principles, cautions };
})();
