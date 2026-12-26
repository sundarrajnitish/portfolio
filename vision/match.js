/* Related-work finder. Reads a project scope in the browser, ties each topic it recognises to work on this page,
 * and lists the ones not covered here. Nothing is sent anywhere. Rules: [pattern, floor or -1, target id, EN, FR]. */
{
  const $ = (id) => document.getElementById(id);
  const fr = () => document.documentElement.dataset.lang === 'fr';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const RULES = [
    ['epms|scada|power monitoring|surveillance électrique', 0, 'p-scada', 'Current work: EPMS and SCADA for data centres, hospitals and industrial plants.', 'Travail actuel : EPMS et SCADA pour centres de données, hôpitaux et usines.'],
    ['modbus(?: tcp| rtu)?|bacnet|ot networks?|réseaux? to', 0, 'p-scada', 'Register maps, segmented OT Ethernet, Modbus gateways and BACnet exposure, in the current role.', 'Tables de registres, Ethernet TO segmenté, passerelles Modbus et exposition BACnet, au poste actuel.'],
    ['fat ?/ ?sat|(?:site|factory) acceptance|commissioning|mise en service|essais d’acceptation', 0, 'p-scada', 'Verifies systems from factory tests to site commissioning in the current role.', 'Valide les systèmes, des essais en usine à la mise en service, au poste actuel.'],
    ['switchgear|appareillage|\\bups\\b|\\basi\\b|generators?|génératrices?|2n|redundan\\w+|redondan\\w+|data[- ]cent(?:er|re)s?|centres? de données', 0, 'p-scada', 'Unites switchgear, UPS, generators and relays in one view. A 2N one-line runs live on this page.', 'Unifie appareillage, ASI, génératrices et relais. Un unifilaire 2N fonctionne en direct sur cette page.'],
    ['can bus|bus can|telemetry|télémétrie', 0, 'p-f1', 'Real Grand Prix telemetry over a 500 kbit/s CAN bus, every frame CRC-checked.', 'Vraie télémétrie de Grand Prix sur un bus CAN à 500 kbit/s, chaque trame contrôlée par CRC.'],
    ['matlab|simulink', 0, 'p-f1', 'One message catalogue shared across Python, MATLAB and Simulink.', 'Un seul catalogue de messages partagé entre Python, MATLAB et Simulink.'],
    ['formal (?:verification|equivalence|methods|proofs?)|vérification formelle|equivalence checking', 1, 'p-dds', '14 of 14 planted netlist bugs found and repaired in about 5 seconds with open-source formal tools.', '14 bogues sur 14 trouvés et réparés en environ 5 secondes avec des outils formels libres.'],
    ['uvm|systemverilog|functional verification|vérification fonctionnelle|test ?bench(?:es)?|bancs? d’essai|scoreboards?', 1, 'p-calc', 'Self-checking testbench for IBM Calc1 and a full UVM environment for Calc3.', 'Banc d’essai autovérifiant pour IBM Calc1 et environnement UVM complet pour Calc3.'],
    ['vhdl|\\brtl\\b|processors?|processeurs?|computer architecture|digital design|conception numérique', 1, 'p-mips', 'A five-stage pipelined processor in VHDL, checked on 1,000 random programs.', 'Un processeur pipeliné à cinq étages en VHDL, vérifié sur 1 000 programmes aléatoires.'],
    ['root[- ]cause|cause racine|failure analysis|analyse de défaillance', 1, 'p-calc', 'Traced all 3,321 failing additions to a single bridge between two nets.', 'A ramené 3 321 additions fautives à un seul pont entre deux signaux.'],
    ['golden models?|modèles? de référence|digital twins?|jumeaux? numériques?|ai[- ]generated (?:code|rtl)|code généré par (?:l’)?ia', 1, 'p-mips', 'A digital twin cross-checked cycle for cycle across 98,669 cycles.', 'Un jumeau numérique comparé cycle par cycle sur 98 669 cycles.'],
    ['locali[sz]ation|localisation|lidar|sensor fusion|fusion de capteurs|state estimation|estimation d’état', 2, 'p-mcl', 'Particle filter holding 4 cm median scan error, and recovering a kidnapped robot in 5 of 5 runs.', 'Filtre à particules : 4 cm d’erreur médiane, et robot enlevé retrouvé dans 5 essais sur 5.'],
    ['motion planning|planification de mouvement|control systems?|systèmes de commande|closed[- ]loop|boucle fermée|\\bpid\\b|self[- ]driving|conduite autonome', 2, 'craft', 'Self-Driving Cars (University of Toronto) and Control of Mobile Robots (Georgia Tech), with live labs.', 'Self-Driving Cars (Université de Toronto) et Control of Mobile Robots (Georgia Tech), avec labos en direct.'],
    ['embedded|embarqués?|firmware|micrologiciels?|microcontrollers?|microcontrôleurs?|arduino', 2, 'p-farme', 'Two-controller farm robot that keeps motor safety apart from Wi-Fi.', 'Robot agricole à deux contrôleurs qui isole la sécurité moteur du Wi-Fi.'],
    ['functional safety|sécurité fonctionnelle|interlocks?|verrouillages?|fail[- ]safes?|fault[- ]toleran\\w+|tolérance aux pannes', 2, 'p-hydro', 'Grow controller that locks out dosing when its pH probe lies.', 'Contrôleur de culture qui bloque le dosage lorsque la sonde de pH ment.'],
    ['computer vision|vision par ordinateur|machine vision|teleoperation|téléopération', 2, 'p-rtmc', 'A webcam reads 20 gestures and drives a remote robotic hand in real time.', 'Une webcam lit 20 gestes et pilote une main robotique à distance en temps réel.'],
    ['\\bcad\\b|\\bcao\\b|fusion 360|3d[- ]print\\w*|impression 3d|generative design|conception générative|mechanical design|conception mécanique', 2, 'p-rtmc', 'Robotic hand designed in Fusion 360 with generative design, then 3D-printed.', 'Main robotique conçue dans Fusion 360 par conception générative, puis imprimée en 3D.'],
    ['machine learning|apprentissage automatique|deep learning|apprentissage profond|tensorflow|edge ai|ia embarquée|quanti[sz]ation|quantification', 3, 'craft', 'Deep Learning and TensorFlow deployment specializations, with a live quantization lab.', 'Spécialisations en apprentissage profond et déploiement TensorFlow, avec labo de quantification.'],
    ['\\baws\\b|serverless|sans serveur|dynamodb|distributed systems|systèmes distribués', 3, 'p-auction', 'Serverless auction engine on AWS: 43 ms p95 with 300 concurrent members and no lost bids.', 'Moteur d’enchères sans serveur sur AWS : 43 ms au p95 avec 300 membres, aucune mise perdue.'],
    ['real[- ]time systems?|systèmes? temps réel|websockets?|low[- ]latency|faible latence|concurrency|concurrence', 3, 'p-auction', 'Atomic conditional writes in place of lock servers, load-tested with 300 live members.', 'Écritures conditionnelles atomiques plutôt que verrous, testées avec 300 membres en direct.'],
    ['payments?|paiements?|stripe|webhooks?|idempoten\\w+', 3, 'p-softhub', 'Licences granted only by signed webhooks, at about US$0.07 a day.', 'Licences accordées uniquement par webhooks signés, pour environ 0,07 $ US par jour.'],
    ['react|front[- ]?end|interfaces? web|accessibility|accessibilité', 3, 'p-crimson', 'React 19 rebuild with automated accessibility checks on every commit.', 'Refonte en React 19 avec contrôles d’accessibilité automatisés à chaque commit.'],
    ['python', 0, 'p-f1', 'Telemetry logging and analysis in Python, plus the Python for Everybody series.', 'Journalisation et analyse de télémétrie en Python, plus la série Python for Everybody.'],
    ['sense of responsibility|responsibility|accountab\\w+|ownership|sens des responsabilités|responsabilité|imputabilité', -1, 'p-scada', 'Verifies critical systems from factory test to live handover.', 'Valide des systèmes critiques de l’essai en usine à la mise en service.'],
    ['safety[- ](?:mindset|culture|first|minded)|workplace safety|culture de sécurité|santé et sécurité|sst', -1, 'p-wheelchair', 'Puts the stop closest to the danger: a 25 cm collision veto no command can override.', 'Place l’arrêt au plus près du danger : un veto à 25 cm qu’aucune commande ne peut contourner.'],
    ['problem[- ]solving|troubleshoot\\w*|résolution de problèmes|dépannage|critical thinking|analytical thinking|esprit critique|esprit d’analyse', -1, 'p-calc', 'Kept going until one model explained all 3,321 failures, digit for digit.', 'A persisté jusqu’à ce qu’un seul modèle explique les 3 321 échecs, chiffre pour chiffre.'],
    ['integrity|honesty|ethics|intégrité|honnêteté|éthique', -1, 'p-arith', 'Says openly that version 1 failed, then shows the rebuilt version 2 and its 83 regression runs.', 'Dit ouvertement que la version 1 a échoué, puis montre la version 2 et ses 83 tests de régression.'],
    ['communication(?: skills)?(?! protocol| bus)|communicator|stakeholders?|teamwork|collaboration|travail d’équipe|parties prenantes', -1, 'about', 'Works in English and French with Montréal teams and sites.', 'Travaille en anglais et en français avec des équipes et des chantiers montréalais.'],
    ['continuous learning|lifelong learning|willingness to learn|adaptab\\w+|apprentissage continu|capacité d’adaptation', -1, 'craft', '14 certifications and programs beyond two degrees, seven with live labs here.', '14 certifications et programmes en plus de deux diplômes, dont sept avec labo en direct ici.'],
    ['bilingual|bilingue|french|français', -1, 'about', 'English native or bilingual, French professional working. This page runs in both.', 'Anglais natif ou bilingue, français professionnel. Cette page existe dans les deux langues.'],
    ['p\\.? ?eng\\b\\.?|\\boiq\\b|professional engineer|licensed engineer', -1, 'about', 'Candidate to the Engineering Profession (CPI) with the OIQ. Not yet a full licence.', 'Candidat à la profession d’ingénieur (CPI) à l’OIQ. Pas encore le permis complet.'],
    ['master[’\']?s?(?: degree)?|m\\.eng|maîtrise|bachelor[’\']?s?(?: degree)?|baccalauréat', -1, 'about', 'M.Eng, Electrical and Computer, Concordia 2025. B.Tech, Mechatronics, SRMIST 2022.', 'M.Ing. en génie électrique et informatique, Concordia 2025. B.Tech en mécatronique, SRMIST 2022.'],
    ['construction sites?|chantiers?|asp construction', -1, 'craft', 'Completed the Québec course on health and safety on construction sites.', 'Cours québécois de santé et sécurité sur les chantiers de construction suivi.'],
  ];
  const GAPS = 'fpgas?|kubernetes|docker|terraform|c\\+\\+|\\brust\\b|\\bgolang\\b|\\bjava\\b|typescript|pytorch|\\bros ?2?\\b|\\bslam\\b|\\bplcs?\\b|automates? programmables?|ladder logic|azure|google cloud|\\bgcp\\b|autocad|revit|etap|skm|arc[- ]flash|arc électrique|iec 62443|cybersecurity|cybersécurité|postgresql|\\bllms?\\b|\\brag\\b|people management|gestion d’équipe|\\bpmp\\b';
  const SAMPLES = {
    power: ['AI data centre campus, 2N. One EPMS and SCADA view over switchgear, UPS and generators. Modbus TCP gateways, BACnet to the building system. Site acceptance, then commissioning. A root cause for every trip.',
      'Campus de centres de données IA, 2N. Une seule vue EPMS et SCADA sur l’appareillage, l’ASI et les génératrices. Passerelles Modbus TCP, BACnet vers la gestion du bâtiment. Essais d’acceptation, puis mise en service. Une cause racine pour chaque déclenchement.'],
    proof: ['Custom processor, RTL partly drafted with AI. Golden model first, then a UVM environment. Formal verification from source to gates. No failure closed without a root cause.',
      'Processeur sur mesure, RTL en partie rédigé avec l’IA. Modèle de référence d’abord, puis un environnement UVM. Vérification formelle du code source aux portes. Aucun échec clos sans cause racine.'],
    robots: ['Mobile robots in a working warehouse. Lidar localization that recovers when a robot is moved. Embedded interlocks that act without the network. Telemetry to a serverless backend.',
      'Robots mobiles dans un entrepôt en activité. Localisation lidar qui se rétablit quand un robot est déplacé. Verrouillages embarqués qui agissent sans le réseau. Télémétrie vers un service sans serveur.'],
    systems: ['Site to cloud. OT networks and CAN bus telemetry into AWS. Real-time systems with low latency under load. Edge AI beside the machine, interlocks underneath it.',
      'Du site au nuage. Réseaux TO et télémétrie sur bus CAN vers AWS. Systèmes temps réel à faible latence sous charge. IA embarquée près de la machine, verrouillages en dessous.'],
  };

  const box = $('posting'), ink = $('postingInk'), list = $('matches'), sum = $('matchSum'), gapLine = $('gapLine'), copy = $('copyPack'), wrap = $('scan');
  const picks = [...document.querySelectorAll('[data-role]')];
  const tags = [...document.querySelectorAll('.match .floor-tag b')];
  const straight = (s) => s.replace(/'/g, '’');                            // same length, so offsets still line up
  let role = 'power', found = [], missing = [], shown = '';

  function read(text) {
    const t = straight(text), marks = [];
    found = []; missing = [];
    for (const [pat, floor, id, en, f] of RULES) {
      const hits = [...t.matchAll(new RegExp('(?<![\\p{L}\\d])(?:' + straight(pat) + ')(?![\\p{L}\\d])', 'giu'))];
      if (!hits.length) continue;
      const words = [...new Set(hits.map((m) => m[0].toLowerCase()))].map((w) => hits.find((m) => m[0].toLowerCase() === w)[0]);
      found.push({ floor, id, en, fr: f, words, at: hits[0].index });
      hits.forEach((m) => marks.push([m.index, m.index + m[0].length, 1]));
    }
    for (const m of t.matchAll(new RegExp('(?<![\\p{L}\\d])(?:' + GAPS + ')(?![\\p{L}\\d+])', 'giu'))) {
      if (!missing.some((w) => w.toLowerCase() === m[0].toLowerCase())) missing.push(m[0]);
      marks.push([m.index, m.index + m[0].length, 0]);
    }
    found.sort((a, b) => a.at - b.at);
    return marks.sort((a, b) => a[0] - b[0]);
  }

  function paint(animate) {
    const text = box.value, marks = read(text);
    ink.textContent = '';
    let at = 0, n = 0;
    for (const [a, b, ok] of marks) {
      if (a < at) continue;
      ink.append(text.slice(at, a));
      const m = make('mark', ok ? '' : 'gap', text.slice(a, b)); m.style.setProperty('--n', n++);
      ink.append(m); at = b;
    }
    ink.append(text.slice(at) + '\n');
    box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px';

    const n2 = found.length, F = fr();
    sum.textContent = !text.trim() ? (F ? 'Décrivez un système pour commencer.' : 'Describe a system to start.')
      : !n2 ? (F ? 'Rien de lié dans les travaux présentés ici.' : 'Nothing related in the work shown here.')
      : F ? `${n2} point${n2 > 1 ? 's' : ''} en commun` : `${n2} point${n2 > 1 ? 's' : ''} in common`;
    const key = found.map((f) => f.en).join() + F;
    if (key !== shown) {
      shown = key; list.textContent = '';
      found.forEach((f, i) => {
        const li = make('li'), a = make('a'); li.style.setProperty('--n', i);
        a.href = '#' + f.id;
        a.append(make('b', '', f.words.slice(0, 3).join(', ')), make('span', '', F ? f.fr : f.en), make('i', '', F ? 'Voir le travail' : 'See the work'));
        a.addEventListener('click', (e) => { e.preventDefault(); window.PortfolioNav.goToProject(f.id); });
        li.append(a); list.append(li);
      });
    }
    gapLine.hidden = !missing.length;
    gapLine.textContent = missing.length ? (F ? 'Non couvert ici : ' : 'Not covered here: ') + missing.join(', ') : '';
    copy.disabled = !found.length;
    const per = [0, 1, 2, 3].map((k) => found.filter((f) => f.floor === k).length);
    tags.forEach((t, i) => { t.textContent = per[i] || ''; t.parentElement.classList.toggle('dim', !per[i]); });
    if (window.Machine) window.Machine.light(per.some(Boolean) ? per.map(Boolean) : [true, true, true, true]);
    if (animate && !calm) for (const el of [wrap, list]) { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  }
  function choose(id, animate) {
    role = id;
    picks.forEach((b) => { const on = b.dataset.role === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    if (id) box.value = SAMPLES[id][+fr()];
    paint(animate);
  }
  picks.forEach((b) => b.addEventListener('click', () => choose(b.dataset.role, true)));
  box.addEventListener('input', () => { if (role) { role = ''; picks.forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); } paint(false); });
  $('clearPost').addEventListener('click', () => { box.value = ''; role = ''; picks.forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); paint(false); box.focus(); });
  document.addEventListener('langchange', () => { if (role) choose(role, false); else paint(false); });
  let wide = 0;
  const fit = new ResizeObserver(() => { if (wrap.clientWidth !== wide) { wide = wrap.clientWidth; box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px'; } });
  fit.observe(wrap);

  /* a plain-text list: every line is a claim on this page with its public source where there is one */
  function sheet() {
    const F = fr(), out = [F ? '# Nitish Sundarraj : travaux liés' : '# Nitish Sundarraj: related work', ''];
    for (const f of found) {
      const links = [...document.querySelectorAll(`#${f.id} .links a`)].map((a) => a.href);
      out.push(`- ${f.words.join(', ')}: ${F ? f.fr : f.en}${links.length ? ' ' + links.join(' ') : ''}`);
    }
    if (missing.length) out.push('', (F ? 'Non couvert : ' : 'Not covered: ') + missing.join(', '));
    out.push('', 'LinkedIn: https://www.linkedin.com/in/sundarrajnitish/', 'GitHub: https://github.com/sundarrajnitish');
    return out.join('\n');
  }
  copy.addEventListener('click', async () => {
    const text = sheet(), say = $('copySay');
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const t = make('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } t.remove(); copy.focus();
    }
    say.textContent = ok ? (fr() ? 'Copié.' : 'Copied.') : (fr() ? 'Copie bloquée par le navigateur.' : 'The browser blocked copying.');
  });
  choose('power', false);
}
