/* EVA — documentation : thème, menu, recherche, copier, exécuter dans JeAlgo — AGPL-3.0-or-later */
(function(){
  var racine=document.documentElement;
  var CLE='jealgo_theme';
  function lire(c){try{return localStorage.getItem(c);}catch(e){return null;}}
  function ecrire(c,v){try{localStorage.setItem(c,v);return true;}catch(e){return false;}}
  function appliquer(t){racine.setAttribute('data-theme',t);var b=document.getElementById('btn-theme');if(b)b.textContent=t==='sombre'?'☀ Clair':'🌙 Sombre';}
  var theme=lire(CLE)==='clair'?'clair':'sombre';appliquer(theme);
  document.addEventListener('DOMContentLoaded',function(){
    appliquer(theme);
    var bt=document.getElementById('btn-theme');
    if(bt)bt.addEventListener('click',function(){theme=theme==='sombre'?'clair':'sombre';ecrire(CLE,theme);appliquer(theme);});
    var bg=document.getElementById('burger'),mn=document.getElementById('menu');
    if(bg)bg.addEventListener('click',function(){mn.classList.toggle('ouvert');});
    var cur=document.querySelector('#menu a.courant');if(cur){var d=cur.closest('details');if(d)d.open=true;cur.scrollIntoView({block:'center'});}

    /* copier */
    document.querySelectorAll('.bloc .copier').forEach(function(b){
      b.addEventListener('click',function(){
        var code=b.closest('.bloc').querySelector('pre.code').textContent;
        var fini=function(){var o=b.textContent;b.textContent='✓ Copié';setTimeout(function(){b.textContent=o;},1400);};
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(fini,function(){repli(code,fini);});else repli(code,fini);
      });
    });
    function repli(t,f){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');}catch(e){}a.remove();f();}

    /* exécuter dans JeAlgo : même origine => mêmes fichiers (localStorage) */
    var PREF='jealgo_';
    function getListe(){try{return JSON.parse(lire(PREF+'liste')||'[]');}catch(e){return [];}}
    function copieSure(texte){
      /* range un texte à ne jamais perdre dans brouillons/avant_doc*.algo (sans doublon) */
      var liste=getListe(),i,n;
      for(i=0;i<liste.length;i++){if(liste[i].indexOf('brouillons/avant_doc')===0&&lire(PREF+liste[i])===texte)return;}
      var nom='brouillons/avant_doc.algo';n=1;
      while(liste.indexOf(nom)!==-1||lire(PREF+nom)!==null){n++;nom='brouillons/avant_doc_'+n+'.algo';}
      ecrire(PREF+nom,texte);liste.push(nom);ecrire(PREF+'liste',JSON.stringify(liste));
    }
    document.querySelectorAll('.bloc .run').forEach(function(b){
      b.addEventListener('click',function(){
        var bloc=b.closest('.bloc'),code=bloc.querySelector('pre.code').textContent;
        var nom='documentation/'+bloc.getAttribute('data-fichier');
        try{
          /* 1. le brouillon en cours de l'élève */
          var tb=lire(PREF+'brouillon_texte'),cb=lire(PREF+'brouillon_chemin')||'';
          var enreg=cb?lire(PREF+cb):null;
          if(tb&&tb.trim()&&tb!==enreg&&tb!==code)copieSure(tb);
          /* 2. une version modifiée du même exemple */
          var ancien=lire(PREF+nom);
          if(ancien!==null&&ancien!==code)copieSure(ancien);
          /* 3. écrire l'exemple comme fichier JeAlgo et en faire le brouillon */
          if(!ecrire(PREF+nom,code))throw new Error('stockage');
          var liste=getListe();if(liste.indexOf(nom)===-1){liste.push(nom);ecrire(PREF+'liste',JSON.stringify(liste));}
          ecrire(PREF+'autoexec','1');ecrire(PREF+'brouillon_texte',code);ecrire(PREF+'brouillon_titre',nom);ecrire(PREF+'brouillon_chemin',nom);
          window.location.href='../index.html';
        }catch(e){
          alert("Impossible d'ouvrir JeAlgo automatiquement.\nUtilise le bouton « Copier », puis colle le code dans JeAlgo.\n\nCannot open JeAlgo automatically.\nUse the « Copier » button, then paste the code into JeAlgo.");
        }
      });
    });


    /* signaler une erreur : même système que JeAlgo (même adresse, même file d'attente hors ligne) */
    var ENDPOINT='https://script.google.com/macros/s/AKfycbzExZaf1tNxDc3M4SpOhYk63hMwoWod63VETHJtls2GjdWoAux7v8uSVVkwoizps-zdMQ/exec';
    var sig=document.getElementById('signal'),sigT=document.getElementById('signal-texte');
    function rapportDoc(){
      return ['### Signalement de la DOCUMENTATION EVA','### Description',(sigT.value.trim()||'(non précisée)'),'','### Contexte',
        '- Doc EVA : v0.0.0-PreAlpha','- Page : '+document.title+' ('+location.pathname+')','- Navigateur : '+navigator.userAgent,'- Écran : '+innerWidth+'x'+innerHeight].join('\n');
    }
    function baseFile(){return new Promise(function(ok,ko){var r=indexedDB.open('jealgo-signalements',1);r.onupgradeneeded=function(){r.result.createObjectStore('file',{keyPath:'id'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){ko(r.error);};});}
    function mettreEnFile(rapport){
      return baseFile().then(function(base){
        return new Promise(function(ok,ko){var t=base.transaction('file','readwrite');t.objectStore('file').put({id:Date.now()+'-'+Math.random().toString(36).slice(2,7),url:ENDPOINT,rapport:rapport});t.oncomplete=function(){base.close();ok();};t.onerror=function(){ko(t.error);};});
      }).then(function(){return navigator.serviceWorker.ready.then(function(reg){if('sync' in reg)return reg.sync.register('envoi-signalements');}).catch(function(){});});
    }
    document.querySelectorAll('.lien-signaler').forEach(function(b){b.addEventListener('click',function(){sig.classList.add('ouvert');setTimeout(function(){sigT.focus();},50);});});
    document.getElementById('signal-annuler').addEventListener('click',function(){sig.classList.remove('ouvert');});
    sig.addEventListener('click',function(e){if(e.target===sig)sig.classList.remove('ouvert');});
    document.getElementById('signal-copier').addEventListener('click',function(){var t=rapportDoc(),b=this;var f=function(){var o=b.textContent;b.textContent='✓ Copié';setTimeout(function(){b.textContent=o;},1400);};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(f,function(){repli(t,f);});else repli(t,f);});
    document.getElementById('signal-envoyer').addEventListener('click',function(){
      var b=this,rapport=rapportDoc();b.disabled=true;b.textContent='⏳ Envoi…';
      var fin=function(msg){b.disabled=false;b.textContent='📨 Envoyer';sigT.value='';sig.classList.remove('ouvert');alert(msg);};
      var enFile=function(){mettreEnFile(rapport).then(function(){fin('📨 Pas de connexion : signalement gardé, il partira dès que le navigateur sera en ligne.\n// No connection: report kept, it will be sent when the browser is online.');},function(){b.disabled=false;b.textContent='📨 Envoyer';alert("Envoi et sauvegarde impossibles. Utilise « Copier le rapport ».\n// Sending and saving failed. Use « Copier le rapport ».");});};
      if(!navigator.onLine){enFile();return;}
      fetch(ENDPOINT,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({rapport:rapport})}).then(function(){fin('✅ Signalement envoyé, merci !\n// Report sent, thank you!');},enFile);
    });

    /* recherche */
    var rech=document.getElementById('recherche'),inp=document.getElementById('champ'),res=document.getElementById('resultats'),sel=-1;
    function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
    function ouvrir(){rech.classList.add('ouvert');inp.value='';res.innerHTML='';sel=-1;setTimeout(function(){inp.focus();},30);}
    function fermer(){rech.classList.remove('ouvert');}
    function echap(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    function chercher(){
      var q=norm(inp.value.trim());if(!q){res.innerHTML='';return;}
      var mots=q.split(/\s+/),sortie=[];
      (window.DOC_INDEX||[]).forEach(function(p){
        var cibles=[{t:p.titre,id:'',r:p.titre}].concat(p.titres.map(function(h){return {t:h.t,id:'#'+h.id,r:h.t};}));
        var score=0,meilleur=null;
        cibles.forEach(function(c,i){var n=norm(c.t);if(mots.every(function(m){return n.indexOf(m)!==-1;})){var s=i===0?10:6;if(s>score){score=s;meilleur=c;}}});
        var corps=norm(p.texte),extrait='';
        if(!meilleur&&mots.every(function(m){return corps.indexOf(m)!==-1;})){
          score=1;var k=corps.indexOf(mots[0]);extrait=p.texte.substr(Math.max(0,k-40),120);
          meilleur={id:'',r:p.titre};
        }
        if(meilleur)sortie.push({p:p,c:meilleur,s:score,x:extrait});
      });
      sortie.sort(function(a,b){return b.s-a.s;});sortie=sortie.slice(0,12);
      if(!sortie.length){res.innerHTML='<div class="vide">Aucun résultat pour « '+echap(inp.value)+' ».</div>';return;}
      res.innerHTML=sortie.map(function(o,i){
        return '<a href="'+o.p.slug+'.html'+o.c.id+'"'+(i===0?' class="sel"':'')+'><b>'+echap(o.c.r)+'</b><small>'+echap(o.p.section)+' › '+echap(o.p.titre)+(o.x?' — …'+echap(o.x)+'…':'')+'</small></a>';
      }).join('');sel=0;
    }
    inp.addEventListener('input',chercher);
    inp.addEventListener('keydown',function(e){
      var liens=res.querySelectorAll('a');if(!liens.length)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();liens[sel]&&liens[sel].classList.remove('sel');sel=(sel+(e.key==='ArrowDown'?1:-1)+liens.length)%liens.length;liens[sel].classList.add('sel');liens[sel].scrollIntoView({block:'nearest'});}
      if(e.key==='Enter'){e.preventDefault();window.location.href=liens[sel].getAttribute('href');}
    });
    rech.addEventListener('click',function(e){if(e.target===rech)fermer();});
    document.getElementById('btn-search').addEventListener('click',ouvrir);
    document.addEventListener('keydown',function(e){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();ouvrir();}
      else if(e.key==='Escape'){fermer();sig.classList.remove('ouvert');}
      else if(e.key==='/'&&!/input|textarea/i.test((document.activeElement||{}).tagName||'')){e.preventDefault();ouvrir();}
    });
  });
})();
