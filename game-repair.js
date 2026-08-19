/* 情緒打地鼠：2026-08-14 遊戲狀態、地洞遮罩與版面修正。 */
(() => {
  const repairStyle=document.createElement('style');
  repairStyle.id='mole-state-repair-style';
  repairStyle.textContent=String.raw`
    /* 按鈕改為遊戲一致的手繪圓角樣式，避免瀏覽器預設灰色按鈕。 */
    #startBtn,#restartBtn{display:inline-flex;align-items:center;justify-content:center;min-width:156px;min-height:50px;margin:10px auto 0;padding:12px 29px;border:0;border-radius:999px;background:#709d58;color:#fff;font-weight:900;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 5px 0 #4b7747;touch-action:manipulation}
    #startBtn:hover,#restartBtn:hover{filter:brightness(1.05);transform:translateY(-1px)}
    #startBtn:active,#restartBtn:active{transform:translateY(3px);box-shadow:0 2px 0 #4b7747}
    .subtitle{width:100%;margin:0 auto 22px;text-align:center}
    .intro{padding:20px 24px 24px}
    .intro p{margin:6px 0}
    .character-picker,.chooser{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;margin:12px 0 14px}
    .intro .character-card{width:156px;padding:7px 8px 10px}
    .intro .character-card img{width:112px;height:128px;margin-bottom:3px}

    /* 地洞前緣只保留下方的手繪土石，裁成弧形以消除橫向深色直線。 */
    .hole-back,.hole-front{object-fit:contain;object-position:center bottom}
    .hole-front{clip-path:polygon(0 68%,7% 65%,15% 66%,25% 70%,37% 75%,50% 78%,63% 75%,75% 70%,85% 66%,93% 65%,100% 68%,100% 100%,0 100%)}

    /* 舞台可向上延展，但底部仍裁在洞口底緣，避免地鼠從洞的下方漏出。 */
    .mole-stage{overflow:visible;clip-path:inset(-180% 0 0 0)}
    /* 透明點擊層覆蓋整隻可見地鼠，位於地鼠上方、地洞前景下方。 */
    .mole-hitbox{position:absolute;z-index:2;left:50%;bottom:0;width:min(100%,calc(var(--mole-h) * 1.28));height:var(--stage-h);transform:translateX(-50%);clip-path:inset(-180% 0 0 0);pointer-events:none}
    .hole.visible .mole-hitbox{pointer-events:auto;cursor:pointer}
    .hole.rising .mole{animation:mole-rise var(--rise-duration) cubic-bezier(.22,.78,.38,1) forwards}
    .hole.returning .mole{animation:mole-return var(--return-duration) cubic-bezier(.42,0,.72,.25) forwards}
    @keyframes mole-rise{0%{opacity:0;bottom:-82%;transform:translateX(-50%) scale(.93)}12%{opacity:1}100%{opacity:1;bottom:var(--mole-up);transform:translateX(-50%) scale(1)}}
    @keyframes mole-return{0%{opacity:1;bottom:var(--mole-up);transform:translateX(-50%) scale(1)}78%{opacity:1}100%{opacity:0;bottom:-82%;transform:translateX(-50%) scale(.94)}}
    .word{display:block;visibility:hidden;opacity:0;transform:translate(-50%,7px);transition:opacity .16s ease,transform .16s ease}
    /* 題目從地鼠開始上升時就顯示，直到回洞或命中時才淡出。 */
    .hole.rising .word,.hole.visible .word,.hole.word-showing .word{visibility:visible;opacity:1;transform:translate(-50%,0)}
    .hole.returning .word{visibility:visible;opacity:0;transform:translate(-50%,7px)}
    .hole.hit .word{visibility:hidden;opacity:0;transform:translate(-50%,7px)}

    /* 分數固定顯示在角色揮槌畫面的外側，右欄地洞改往左側以免被畫面裁切。 */
    .score-pop{z-index:92;left:calc(100% + 8px);top:-18px}
    .hole:nth-child(3n) .score-pop{left:auto;right:calc(100% + 8px)}

    /* 為每個洞下方的詞卡保留安全空間，不讓最下列超出遊戲框。 */
    .garden{padding-bottom:180px}
    .game-wrap.king .garden{padding-bottom:185px}
    @media(max-width:620px){
      .intro{padding:16px 14px 20px}
      .intro p,.finish p{font-size:15px;line-height:1.55}
      .character-picker,.chooser{gap:12px;margin:10px 0}
      .intro .character-card{width:145px;padding:7px 8px 10px}
      .intro .character-card img{width:102px;height:119px}
      #startBtn,#restartBtn{min-height:46px;margin-top:7px;font-size:18px}
      .garden{padding-bottom:158px}
      .game-wrap.king .garden{padding-bottom:174px}
      .score-pop{left:calc(100% + 2px);top:-14px;font-size:26px}
      .hole:nth-child(3n) .score-pop{right:calc(100% + 2px)}
    }
  `;
  document.head.appendChild(repairStyle);
  document.getElementById('stageTitle').classList.add('stage-pill');
  /* 第三關改為 45 秒；其餘關卡時間維持原設定。 */
  stages[2].seconds=45;
  /*
   * 還原首頁最初設計的男女拿槌子角色。保留原本內嵌圖當備援，
   * 即使 GitHub Pages 暫時快取或網路圖片尚未載入，也不會留下空白選角卡。
   * 版本參數用於要求瀏覽器取用本次發佈的最新圖片；相對路徑仍可直接離線開啟。
   */
  function repairedChoiceImage(selector,fileName){
    const image=document.querySelector(selector);
    if(!image)return;
    const fallback=image.src;
    image.addEventListener('error',()=>{ image.src=fallback; },{once:true});
    image.src='assets/'+fileName+'?v=20260819-2';
  }
  repairedChoiceImage('.character-card[data-character="boy"] img','boy.png');
  repairedChoiceImage('.character-card[data-character="girl"] img','girl.png');

  /*
   * 每次地鼠出現都使用新的編號。舊的 setTimeout 即使晚到，
   * 也不能改動下一隻地鼠，避免詞卡和角色殘留、不同步。
   */
  let repairedStageKey=0;
  let repairedSpawnId=0;
  let repairedActiveHole=null;
  let repairedCountdown=null;
  let repairedSpawnTimer=null;

  function repairedClearHole(hole){
    if(!hole)return;
    hole.classList.remove('rising','visible','returning','word-showing','hit','good','bad','angel-up');
    const word=hole.querySelector('.word');
    if(word)word.textContent='';
    hole.dataset.spawnId='';
    hole.removeAttribute('data-type');
    hole.setAttribute('aria-label','等待情緒詞');
  }

  function repairedCurrent(hole,stageKey,spawnId){
    return stageKey===repairedStageKey&&time>0&&repairedActiveHole===hole&&hole.dataset.spawnId===String(spawnId);
  }

  function repairedTiming(stage){
    /* 延續三關既有難度：小地鼠較慢、中地鼠次之、地鼠王最快。 */
    const values=stage.kind==='small'
      ? {rise:945,returning:360}
      : stage.kind==='medium'
        ? {rise:760,returning:330}
        /* 地鼠王的出洞與回洞時間再縮短 5%。 */
        : {rise:413,returning:238};
    return {
      rise:values.rise,
      returning:values.returning,
      visible:Math.max(500,stage.showDuration-values.rise-values.returning),
      gap:Math.max(150,Math.round(stage.popDuration*.28))
    };
  }

  function repairedBuildHoles(stage){
    const garden=$('#garden');
    garden.innerHTML='';
    for(let i=0;i<stage.holes;i++){
      const hole=document.createElement('button');
      hole.className='hole';
      hole.type='button';
      hole.style.setProperty('--hole-h',stage.holeH+'px');
      hole.style.setProperty('--mole-h',stage.moleH);
      hole.style.setProperty('--stage-h',stage.stageH);
      hole.style.setProperty('--mole-up',stage.riseBottom);
      hole.setAttribute('aria-label','等待情緒詞');
      hole.innerHTML=
        '<img class="hole-back" src="'+art.holeBack+'" alt=""/>'+
        '<span class="mole-stage"><img class="mole" src="'+stage.mole+'" alt=""/></span>'+
        '<span class="mole-hitbox" aria-hidden="true"></span>'+
        '<img class="hole-front" src="'+art.holeFront+'" alt=""/>'+
        '<span class="word"></span>'+
        '<img class="angel" src="'+art.angel+'" alt=""/>'+
        '<span class="star-burst">&#10022;</span><span class="score-pop"></span>';
      hole.addEventListener('pointerdown',repairedHitHole);
      garden.appendChild(hole);
    }
  }

  function repairedPickWord(){
    const stage=stages[stageIndex];
    const source=stageIndex===0
      ? {negative:firstNegativeWords,positive:firstPositiveWords}
      : {negative:negativeWords,positive:positiveWords};
    /*
     * 前兩關先決定情緒類型，再從對應題庫抽詞，才能確保
     * 負面情緒 75%、正面情緒 25%，不受兩份題庫筆數影響。
     */
    const type=stage.boss||Math.random()<.75?'negative':'positive';
    const pool=source[type];
    const candidates=pool.filter(word=>!recent.includes(word));
    const options=candidates.length?candidates:pool;
    return {word:options[Math.floor(Math.random()*options.length)],type};
  }

  function repairedSpawn(stageKey){
    if(stageKey!==repairedStageKey||time<=0)return;
    if(repairedActiveHole)repairedClearHole(repairedActiveHole);
    const stage=stages[stageIndex];
    const holes=Array.from(document.querySelectorAll('.hole'));
    const hole=holes[Math.floor(Math.random()*holes.length)];
    /*
     * 第三關只有一個洞。連續命中時，舊的 hit 類別可能仍在，
     * 會把新地鼠王的詞卡壓成隱藏；新回合開始前一律清除該洞的舊狀態。
     */
    repairedClearHole(hole);
    const item=repairedPickWord();
    const timing=repairedTiming(stage);
    const spawnId=++repairedSpawnId;

    recent.push(item.word);
    if(recent.length>8)recent.shift();
    repairedActiveHole=hole;
    activeHole=hole;
    hole.dataset.spawnId=String(spawnId);
    hole.dataset.type=item.type;
    hole.querySelector('.word').textContent=item.word;
    hole.setAttribute('aria-label',item.word);
    hole.style.setProperty('--rise-duration',timing.rise+'ms');
    hole.style.setProperty('--return-duration',timing.returning+'ms');

    /*
     * 詞卡和新地鼠共用同一個 spawnId：開始上升的同一個畫格即顯示，
     * 因此地鼠王加速後不會再留下較慢的詞卡延遲。
     */
    hole.classList.add('rising','word-showing');
    window.setTimeout(()=>{
      if(!repairedCurrent(hole,stageKey,spawnId))return;
      hole.classList.add('visible');
    },timing.rise);
    window.setTimeout(()=>{
      if(!repairedCurrent(hole,stageKey,spawnId))return;
      hole.classList.remove('visible','rising','word-showing');
      hole.classList.add('returning');
    },timing.rise+timing.visible);
    window.setTimeout(()=>{
      if(!repairedCurrent(hole,stageKey,spawnId))return;
      repairedClearHole(hole);
      repairedActiveHole=null;
      activeHole=null;
    },timing.rise+timing.visible+timing.returning);

    repairedSpawnTimer=window.setTimeout(()=>repairedSpawn(stageKey),timing.rise+timing.visible+timing.returning+timing.gap);
    spawnTimer=repairedSpawnTimer;
  }

  function repairedHitHole(event){
    event.preventDefault();
    const hole=event.currentTarget;
    const spawnId=Number(hole.dataset.spawnId);
    const stageKey=repairedStageKey;
    if(!hole.classList.contains('visible')||!repairedCurrent(hole,stageKey,spawnId))return;

    const good=hole.dataset.type==='negative';
    const wrapRect=$('#gameWrap').getBoundingClientRect();
    const holeRect=hole.getBoundingClientRect();
    hole.style.setProperty('--flight-x',(wrapRect.width/2-(holeRect.left-wrapRect.left+holeRect.width/2))+'px');
    hole.style.setProperty('--flight-y',(52-(holeRect.top-wrapRect.top+holeRect.height*.35))+'px');
    showHitHero(hole);

    /* 命中後立即讓本次地鼠失效，取消舊階段回呼的資格。 */
    repairedActiveHole=null;
    activeHole=null;
    hole.classList.remove('rising','visible','returning','word-showing');
    hole.querySelector('.word').textContent='';
    hole.classList.add('hit',good?'good':'bad');
    const pop=hole.querySelector('.score-pop');
    pop.textContent=good?'+10':'-5';
    if(good){
      score+=10;
      negativeHits++;
      hole.classList.add('angel-up');
      chime(true);
    }else{
      score-=5;
      positiveHits++;
      chime(false);
    }
    $('#score').textContent=score;
    window.setTimeout(()=>{
      /*
       * 舊地鼠王的命中特效結束後，只能清除自己那一輪的類別。
       * 新一輪已經換了 spawnId 時，絕不能動到新詞卡或新特效。
       */
      if(stageKey===repairedStageKey&&hole.dataset.spawnId===String(spawnId)){
        hole.classList.remove('hit','good','bad','angel-up');
      }
    },1550);
  }

  function repairedStartStage(){
    clearInterval(timer);
    clearTimeout(spawnTimer);
    clearInterval(repairedCountdown);
    clearTimeout(repairedSpawnTimer);
    const stageKey=++repairedStageKey;
    repairedActiveHole=null;
    activeHole=null;
    const stage=stages[stageIndex];
    time=stage.seconds;
    $('#score').textContent=score;
    $('#time').textContent=time;
    $('#stageTitle').textContent=stage.name;
    /*
     * 關卡引導文字：第一、二關共用；地鼠王關使用專屬說明。
     * 每次切換關卡或重新開始都由此處重新寫入。
     */
    $('#levelNote').textContent=stage.boss
      ? '地鼠王只會帶來負面情緒，找到它吧！全部送進白光中淨化。'
      : '找出負面情緒，點擊它！把它送進白光中淨化。';
    const wrap=$('#gameWrap');
    wrap.className='game-wrap '+stage.kind;
    $('#hitHero').classList.remove('show');
    repairedBuildHoles(stage);

    repairedCountdown=window.setInterval(()=>{
      if(stageKey!==repairedStageKey)return;
      time--;
      $('#time').textContent=time;
      if(time>0)return;
      clearInterval(repairedCountdown);
      clearTimeout(repairedSpawnTimer);
      repairedStageKey++;
      document.querySelectorAll('.hole').forEach(repairedClearHole);
      repairedActiveHole=null;
      activeHole=null;
      window.setTimeout(()=>{
        if(repairedStageKey===stageKey+1)repairedNextStage();
      },420);
    },1000);
    timer=repairedCountdown;
    repairedSpawnTimer=window.setTimeout(()=>repairedSpawn(stageKey),520);
    spawnTimer=repairedSpawnTimer;
  }

  function repairedNextStage(){
    stageIndex++;
    if(stageIndex<stages.length)repairedStartStage();
    else repairedEndGame();
  }

  function repairedEndGame(){
    clearInterval(repairedCountdown);
    clearTimeout(repairedSpawnTimer);
    $('#game').classList.add('hidden');
    $('#finish').classList.remove('hidden');
    $('#finalScore').textContent=score;
    $('#negativeHits').textContent=negativeHits;
    $('#positiveHits').textContent=positiveHits;
  }

  function repairedStartGame(){
    clearInterval(timer);
    clearTimeout(spawnTimer);
    clearInterval(repairedCountdown);
    clearTimeout(repairedSpawnTimer);
    repairedStageKey++;
    $('#intro').classList.add('hidden');
    $('#finish').classList.add('hidden');
    $('#game').classList.remove('hidden');
    score=0;
    negativeHits=0;
    positiveHits=0;
    stageIndex=0;
    recent=[];
    repairedStartStage();
  }

  function repairedResetToIntro(){
    clearInterval(timer);
    clearTimeout(spawnTimer);
    clearInterval(repairedCountdown);
    clearTimeout(repairedSpawnTimer);
    repairedStageKey++;
    repairedActiveHole=null;
    activeHole=null;
    $('#game').classList.add('hidden');
    $('#finish').classList.add('hidden');
    $('#intro').classList.remove('hidden');
    window.scrollTo({top:0,behavior:'smooth'});
  }

  /* 移除舊按鈕監聽器，改由修正後的遊戲流程接手。 */
  function repairedControl(id,handler){
    const oldButton=document.getElementById(id);
    const button=oldButton.cloneNode(true);
    button.classList.remove('primary');
    button.classList.add('main-button');
    oldButton.replaceWith(button);
    button.addEventListener('click',handler);
  }
  repairedControl('startBtn',repairedStartGame);
  repairedControl('restartBtn',repairedResetToIntro);
})();
