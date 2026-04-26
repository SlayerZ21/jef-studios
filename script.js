/* ============================================
   SUPABASE CONFIG (remplace par tes vraies clés)
============================================ */
const SUPABASE_URL = 'https://jicdodhbrfqlhihpyyiz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppY2RvZGhicmZxbGhpaHB5eWl6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNTE1MDMsImV4cCI6MjA5MjcyNzUwM30.uquV43JXDcarnpm6Oi_gSMZXo6_LJQg2PKVCjpVizxg';

/* ============================================
   REVEAL ON SCROLL (IntersectionObserver)
============================================ */
(() => {
  const els = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
})();

/* ============================================
   SUPABASE TRACKING — REST API (sans dépendance)
============================================ */
const tracker = (() => {
  let conversationId = null;

  async function call(method, path, body) {
    if (!SUPABASE_URL || SUPABASE_URL.includes('YOUR-PROJECT')) {
      console.warn('Supabase tracking is disabled: missing project config.');
      return null;
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Prefer': 'return=representation',
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        console.error('Supabase tracking request failed.', method, path, res.status);
        return null;
      }
      return await res.json();
    } catch (e) {
      console.error('Supabase tracking request threw an error.', e);
      return null;
    }
  }

  async function start() {
    const data = await call('POST', 'conversations', [{
      user_agent: navigator.userAgent,
      referrer: document.referrer || null,
      completed: false,
      whatsapp_clicked: false,
    }]);
    if (data && data[0]) conversationId = data[0].id;
  }

  async function update(fields) {
    if (!conversationId) return;
    await call('PATCH', `conversations?id=eq.${conversationId}`, fields);
  }

  return { start, update };
})();

/* ============================================
   CHATBOT DEMO — flux 4 étapes
============================================ */
(() => {
  const chat = document.getElementById('chat');
  const finalBox = document.getElementById('demoFinal');
  const finalCta = document.getElementById('finalCta');
  const resetBtn = document.getElementById('resetBot');
  const WA = 'https://wa.me/221756525153';

  const flow = [
    {
      q: "Salut ! 👋 Je suis l'IA de Jëf Studio. Tu es dans quoi ?",
      key: "secteur",
      choices: ["E-commerce", "Créateur de contenu", "Service local"]
    },
    {
      q: "Cool. Tu as déjà un site ?",
      key: "site_actuel",
      choices: ["Oui", "Non", "En projet"]
    },
    {
      q: "Dernière question : ta priorité n°1 ?",
      key: "priorite",
      choices: ["Plus de ventes", "Gagner du temps", "Image pro"]
    },
    {
      q: "Parfait. Je t'envoie une proposition perso sur WhatsApp avec ton contexte. 👇",
      final: true
    }
  ];

  let step = 0;
  let started = false;
  const answers = {};

  function delay(ms){ return new Promise(r => setTimeout(r, ms)); }

  function addBubble(text, who){
    const b = document.createElement('div');
    b.className = 'bubble ' + who;
    b.textContent = text;
    chat.appendChild(b);
    chat.scrollTop = chat.scrollHeight;
  }

  function addTyping(){
    const t = document.createElement('div');
    t.className = 'typing';
    t.id = 'typing';
    t.innerHTML = '<span></span><span></span><span></span>';
    chat.appendChild(t);
    chat.scrollTop = chat.scrollHeight;
    return t;
  }

  async function removeTyping(){
    const t = document.getElementById('typing');
    if (!t) return;
    t.id = '';
    t.classList.add('out');
    await delay(220);
    t.remove();
  }

  function smoothScroll(){
    chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
  }

  function addChoices(choices, onPick){
    const wrap = document.createElement('div');
    wrap.className = 'choices';
    choices.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice';
      btn.textContent = c;
      btn.style.animationDelay = (0.18 + i * 0.07) + 's';
      btn.onclick = async () => {
        wrap.style.transition = 'opacity .25s ease, transform .25s ease';
        wrap.style.opacity = '0';
        wrap.style.transform = 'translateY(-4px)';
        await delay(220);
        wrap.remove();
        addBubble(c, 'user');
        onPick(c);
      };
      wrap.appendChild(btn);
    });
    chat.appendChild(wrap);
    smoothScroll();
  }

  async function next(){
    if (step >= flow.length) return;
    const cur = flow[step];

    addTyping();
    smoothScroll();
    await delay(1100);
    await removeTyping();
    addBubble(cur.q, 'bot');
    smoothScroll();

    if (cur.final) {
      const text = `Salut Jëf ! Voici mon contexte :\n• Secteur : ${answers.secteur}\n• Site actuel : ${answers.site_actuel}\n• Priorité : ${answers.priorite}\n\nJ'attends ta proposition perso 🚀`;
      finalCta.href = `${WA}?text=${encodeURIComponent(text)}`;
      tracker.update({ completed: true });
      finalCta.onclick = () => tracker.update({ whatsapp_clicked: true });
      await delay(450);
      finalBox.classList.add('show');
      return;
    }

    await delay(450);
    addChoices(cur.choices, (val) => {
      answers[cur.key] = val;
      tracker.update({ [cur.key]: val });
      step++;
      next();
    });
  }

  function reset(){
    chat.innerHTML = '';
    finalBox.classList.remove('show');
    step = 0;
    Object.keys(answers).forEach(k => delete answers[k]);
    tracker.start();
    next();
  }

  resetBtn.addEventListener('click', reset);

  // Lazy-start when chat is visible
  const startObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        startObs.disconnect();
        if (!started) {
          started = true;
          tracker.start();
        }
        next();
      }
    });
  }, { threshold: 0.3 });
  startObs.observe(chat);
})();
