(() => {
  'use strict';

  const config = window.PIERRE_CONFIG || {};
  const qs = (s) => document.querySelector(s);
  const qsa = (s) => [...document.querySelectorAll(s)];

  // 1. Menu mobile
  const toggle = qs('.menu-toggle');
  const nav = qs('#nav-links');

  function closeMenu() {
    if (!nav || !toggle) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Ouvrir le menu');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  // 2. Animations au scroll
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('motion');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    qsa('.reveal').forEach((el) => observer.observe(el));
  }

  // 3. Chat interactif de démonstration
  const messages = qs('#messages');
  const input = qs('#chat-input');
  const chatForm = qs('#chat-form');
  const resetBtn = qs('#reset-chat');
  const chatMode = qs('#chat-mode');

  if (messages && input && chatForm) {
    const initialMessages = messages.innerHTML;
    let busy = false;
    let history = [];
    let chatController = null;
    let chatRun = 0;

    if (config.chatEndpoint && chatMode) {
      chatMode.textContent = 'Pierre vous accompagne dans votre projet.';
    }

    function bubble(text, role) {
      const el = document.createElement('div');
      el.className = `message ${role}`;
      const p = document.createElement('p');
      p.textContent = text;
      p.style.whiteSpace = 'pre-line';
      el.append(p);
      messages.append(el);
      messages.scrollTop = messages.scrollHeight;
      return el;
    }

    function setBusy(value) {
      busy = value;
      const btn = chatForm.querySelector('button');
      if (btn) btn.disabled = value;
      qsa('[data-question]').forEach((el) => {
        el.disabled = value;
      });
      messages.setAttribute('aria-busy', String(value));
    }

    function previewAnswer(question) {
      const q = question
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

      if (/35|abonnement|mensuel|mois|comprend|inclus/.test(q)) {
        return 'Pour 35 € HT/mois tout compris : hébergement et maintenance du site, 3 adresses mails pro dans Pierre Mail, votre dashboard, un bilan hebdomadaire chaque semaine, des données comparatives et des conseils concrets pour améliorer votre site.';
      }
      if (/450|refonte|creer|creation|site|prix|tarif|cout/.test(q)) {
        return 'La refonte de votre site est facturée 450 € HT une seule fois. On reprend vos photos et vos textes, un designer prépare vos maquettes, et le site est construit pour le SEO et les IA, livré sous 72 h après validation.';
      }
      if (/bilan|rapport|hebdo|semaine|comparatif|conseil|data|chiffre/.test(q)) {
        return 'Chaque semaine, vous recevez un bilan clair sur ce qui se passe sur votre site (visites, pages consultées, passages des robots IA), des repères comparatifs pour suivre votre évolution et des conseils pratiques pour corriger ce qui peut l’être.';
      }
      if (/mail|boite|adresse|messagerie/.test(q)) {
        return 'L’abonnement inclut 3 adresses mails professionnelles sur votre nom de domaine (ex. contact@, reservations@, direction@) dans Pierre Mail, une messagerie pensée pour être simple et rapide au quotidien.';
      }
      if (/ia|chatgpt|perplexity|geo|seo|google|cite/.test(q)) {
        return 'On structure vos pages et vos informations clés (chambres, services, accès, tarifs) de manière propre et fiable pour que Google et les assistants IA puissent les lire et les citer sans erreur. On suit ensuite leurs passages chaque semaine.';
      }
      if (/resili|contrat|prestataire|domaine|transfert/.test(q)) {
        return 'Avec votre mandat, notre équipe coordonne le transfert de votre nom de domaine et de vos mails, ainsi que la résiliation des anciens contrats web remplacés. On vérifie toujours les préavis avec vous avant d’agir.';
      }
      if (/delai|72|temps|livraison/.test(q)) {
        return 'Votre site est livré sous 72 heures après la validation finale des maquettes, le règlement et la réception de vos éléments.';
      }

      return 'En résumé : 450 € HT pour refaire un site propre (SEO + lisible par les IA), puis 35 € HT/mois tout compris (hébergement, 3 mails pro, bilan hebdomadaire, comparatifs et conseils). Cliquez sur « Prendre rendez-vous » ou laissez votre site ci-dessous pour en parler.';
    }

    async function send(question) {
      question = String(question || '').trim().slice(0, 600);
      if (!question || busy) return;

      bubble(question, 'visitor');
      input.value = '';
      setBusy(true);
      const run = ++chatRun;

      if (!config.chatEndpoint) {
        bubble(previewAnswer(question), 'bot');
        setBusy(false);
        input.focus();
        return;
      }

      const pending = bubble('Pierre prépare sa réponse…', 'bot');
      chatController = new AbortController();
      const timeout = setTimeout(() => chatController?.abort(), 30000);

      try {
        const response = await fetch(config.chatEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: question, history: history.slice(-12) }),
          signal: chatController.signal,
        });
        if (!response.ok) throw new Error('HTTP');
        const result = await response.json();
        if (typeof result.answer !== 'string' || !result.answer.trim()) {
          throw new Error('Réponse manquante');
        }
        if (run !== chatRun) return;
        pending.remove();
        bubble(result.answer, 'bot');
        history.push(
          { role: 'user', content: question },
          { role: 'assistant', content: result.answer }
        );
      } catch {
        if (run === chatRun) {
          pending.remove();
          bubble(
            'Pierre est momentanément indisponible. Réessayez dans un instant ou utilisez le bouton « Prendre rendez-vous ».',
            'bot'
          );
        }
      } finally {
        clearTimeout(timeout);
        if (run === chatRun) {
          setBusy(false);
          chatController = null;
          input.focus();
        }
      }
    }

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      send(input.value);
    });

    qsa('[data-question]').forEach((btn) =>
      btn.addEventListener('click', () => send(btn.dataset.question))
    );

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        chatRun++;
        chatController?.abort();
        chatController = null;
        messages.innerHTML = initialMessages;
        history = [];
        setBusy(false);
        input.value = '';
        messages.scrollTop = 0;
        input.focus();
      });
    }
  }

  // 4. Formulaire de demande
  const form = qs('#request-form');
  const status = qs('#form-status');
  const website = qs('#site-url');

  if (form && status && website) {
    function originChanged() {
      const isNew = form.elements.origin.value === 'new';
      qs('#website-field').hidden = isNew;
      website.disabled = isNew;
      website.required = !isNew;
      qs('#new-project-note').hidden = !isNew;
      status.textContent = '';
    }

    qsa('[name="origin"]').forEach((el) => el.addEventListener('change', originChanged));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const data = Object.fromEntries(new FormData(form));
      if (data.fax) return;

      if (data.origin === 'existing') {
        try {
          const url = new URL(data.website);
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
        } catch {
          status.textContent = 'Indiquez une adresse commençant par https:// ou http://.';
          website.focus();
          return;
        }
      } else {
        data.website = '';
      }

      if (!config.demoEndpoint) {
        status.textContent =
          'Mode aperçu : pour nous joindre directement, utilisez le bouton « Prendre rendez-vous » ou WhatsApp en haut de page.';
        return;
      }

      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      status.textContent = 'Enregistrement de votre demande…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(config.demoEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (result.ok !== true) throw new Error();
        status.textContent =
          result.message || 'Votre demande est bien enregistrée. Nous revenons vers vous rapidement.';
      } catch {
        status.textContent =
          'Impossible de confirmer l’envoi pour le moment. Vous pouvez réessayer ou prendre rendez-vous directement.';
      } finally {
        clearTimeout(timeout);
        button.disabled = false;
      }
    });
  }
})();
