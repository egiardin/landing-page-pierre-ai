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

  // Tarif affiché et présélection de l’offre
  const billing = qs('.billing-switch');
  const billingStatus = qs('#billing-status');
  const requestPlan = qs('#request-plan');

  function updatePrices() {
    const isAnnual = billing.querySelector(':checked').value === 'annual';
    qsa('.price-card').forEach((card) => {
      const price = card.querySelector('[data-monthly]');
      const detail = card.querySelector('[data-annual-total]');
      const promo = card.querySelector('.price-promo');
      promo.hidden = !isAnnual;
      price.textContent = `${isAnnual ? price.dataset.annual : price.dataset.monthly} €`;
      detail.textContent = isAnnual
        ? `${detail.dataset.annualTotal} € HT facturés par an`
        : 'Facturé chaque mois';
    });
  }

  if (billing) {
    billing.addEventListener('change', () => {
      updatePrices();
      billingStatus.textContent = billing.querySelector(':checked').value === 'annual'
        ? 'Tarifs annuels affichés, avec 10 % de réduction.'
        : 'Tarifs mensuels affichés.';
    });
    updatePrices();
    window.addEventListener('pageshow', updatePrices);
  }

  if (requestPlan) {
    qsa('[data-plan]').forEach((link) => {
      link.addEventListener('click', () => {
        requestPlan.value = link.dataset.plan;
      });
    });
  }

  // 3. Chat interactif de démonstration
  const messages = qs('#messages');
  const input = qs('#chat-input');
  const chatForm = qs('#chat-form');
  const resetBtn = qs('#reset-chat');

  if (messages && input && chatForm) {
    const initialMessages = messages.innerHTML;
    let busy = false;
    let history = [];
    let chatController = null;
    let chatRun = 0;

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

      if (/annuel|annee|reduction|remise/.test(q)) {
        return 'L’abonnement annuel donne droit à 10 % de réduction. Les tarifs sont de 378 € HT par an pour Pierre - Heberge, 756 € HT pour Pierre - Communique et 1 512 € HT pour Pierre - S’associe.';
      }
      if (/centralis|ecosysteme|rassembl|tous.*outils|presence web|documents/.test(q)) {
        return 'Pierre réunit en un seul espace votre tableau de bord, vos e-mails, vos documents, votre site et vos insights. Nous prenons en charge l’hébergement, la maintenance, le GEO, le SEO et la valorisation de vos données.';
      }
      if (/\b140\b|sacha|s[’']associe|agent.*client|concurren|data scientist/.test(q)) {
        return 'Pierre - S’associe coûte 140 € HT par mois. Vous retrouvez tout ce qui est inclus dans Pierre - Communique, avec Sacha AI, un agent IA qui répond à vos visiteurs 24 h/24, et des statistiques avancées sur la concurrence réalisées par notre équipe de data scientists. Nous améliorons aussi votre site à partir des données et des recommandations de l’IA, après votre validation.';
      }
      if (/\b70\b|communique|whatsapp|assistant|telephone|\bmobile\b/.test(q)) {
        return 'L’offre Pierre - Communique à 70 € HT par mois inclut Pierre - Heberge et ajoute un assistant IA dans votre messagerie, connecté à WhatsApp pour gérer vos e-mails depuis votre téléphone.';
      }
      if (/\b35\b|pierre\s*-\s*heberge\b|essentiel/.test(q)) {
        return 'Pierre - Heberge coûte 35 € HT par mois. Nous hébergeons et maintenons votre site après sa restructuration. Vous disposez de 3 adresses e-mail professionnelles et recevez un bilan hebdomadaire avec comparaisons et conseils.';
      }
      if (/delai|\b72\b|livraison|combien de temps|quand.*en ligne/.test(q)) {
        return 'Si vous choisissez la refonte, votre site est livré sous 72 heures après l’activation de l’abonnement, la validation de la maquette et la réception de vos contenus.';
      }
      if (/restructur|refonte|design|maquette|frais.*depart|\b400\b|\b200\b/.test(q)) {
        return 'La restructuration de votre site coûte 400 € HT, hors abonnement. Elle couvre le SEO, le GEO et le suivi d’activité. Si vous choisissez aussi une refonte partielle ou complète, ajoutez 200 € HT. Les maquettes réalisées par un designer sont offertes.';
      }
      if (/heberg|\brgpd\b|bilan|rapport|hebdo|comparatif|conseil|data|chiffre|statistique|visiteur|tableau de bord|dashboard|robot/.test(q)) {
        return 'Votre site est hébergé dans l’Union européenne. Selon les paramètres de confidentialité du site, l’IA analyse les données disponibles, comme l’origine des visites, les pages consultées et les passages des robots d’IA. Vous recevez chaque semaine par e-mail un bilan avec nos recommandations et retrouvez ces données dans votre tableau de bord.';
      }
      if (/\bia\b|llm|chatgpt|gemini|perplexity|\bgeo\b|\bseo\b|google|cite|booking|reserv/.test(q)) {
        return 'Nous structurons les informations sur votre activité pour les rendre plus faciles à comprendre par ChatGPT et Gemini. Si ces IA vous citent, vos futurs clients peuvent découvrir votre site, comprendre vos services et vous contacter directement.';
      }
      if (/resili|contrat|prestataire|domaine|transfert|juriste/.test(q)) {
        return 'Un juriste vous accompagne gratuitement. Avec votre mandat, notre équipe coordonne le transfert de votre nom de domaine, de vos e-mails et la résiliation des contrats web remplacés.';
      }
      if (/mail|boite|adresse|messagerie/.test(q)) {
        return 'Les trois offres incluent 3 adresses e-mail professionnelles sur votre nom de domaine dans Pierre Mail. Avec Pierre - Communique, vous pouvez aussi gérer vos e-mails depuis WhatsApp.';
      }

      return 'Pierre restructure et gère votre site pour travailler sa visibilité sur ChatGPT et Gemini. Vous disposez d’une messagerie professionnelle et recevez un bilan chaque semaine. Trois offres sont disponibles à 35, 70 et 140 € HT par mois, avec 10 % de réduction en paiement annuel. La restructuration du site coûte 400 € HT et une refonte partielle ou complète ajoute 200 € HT, maquettes offertes.';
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
      if (data.plan && billing) {
        data.billing = billing.querySelector(':checked').value;
      } else {
        delete data.plan;
      }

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
