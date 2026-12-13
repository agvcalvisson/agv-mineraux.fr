/* Association Géologique de la Vaunage — scripts du site
   1. Menu mobile  2. Galerie (agrandissement)  3. Formulaires
   Rien à modifier ici, sauf les 2 adresses de formulaires dans config ci-dessous. */
{
  const config = {
    // Adresse fournie par Formspree (voir le guide, étape « Formulaire de contact »)
    contact: "https://formspree.io/f/xqpbqbja",
    // Adresse fournie par Brevo (voir le guide, étape « Newsletter »)
    newsletter: "https://bae53134.sibforms.com/serve/MUIFAM1HQxWsGu4wXC4vIjhuoLl6ZaRX3mj-h6eAvCrsuCdHwDJ0RfMDnYi9jLM1oa5O_71k4GT35VKDsNp_gc-CSXRb4zaJaI5dgsjcBSmsjh4yuKGbDW4oF5UI7AAydrf6rfTj6gyTzZsXFZICli_NOZPl4cySgvfhavDbItH2zCuHSEucReA9Wz_vh3y-bOMmzVLivJSdQV89tw=="
  };

  // 1. Menu mobile
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (btn && nav) btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  // 2. Galerie
  const lb = document.querySelector('.lightbox');
  if (lb) {
    const items = [...document.querySelectorAll('.gallery button')];
    const big = lb.querySelector('img');
    const count = lb.querySelector('.lb-count');
    let i = 0;
    const show = n => {
      i = (n + items.length) % items.length;
      const im = items[i].querySelector('img');
      big.src = im.currentSrc || im.src;
      big.alt = im.alt;
      count.textContent = (i + 1) + ' / ' + items.length;
    };
    const close = () => { lb.classList.remove('open'); items[i].focus(); };
    items.forEach((b, n) => b.addEventListener('click', () => { show(n); lb.classList.add('open'); lb.querySelector('.lb-close').focus(); }));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
  }

  // 3. Formulaires (envoi sans quitter la page)
  const send = async (form, url, okText) => {
    const msg = form.querySelector('.form-msg');
    if (url.includes('VOTRE_')) { msg.textContent = "Formulaire pas encore relié : suivez l'étape correspondante du guide."; return; }
    msg.textContent = 'Envoi en cours…';
    try {
      const data = new FormData(form);
      // Champs attendus par Brevo (identiques à son code d'intégration)
      if (url.includes('sibforms')) { data.append('email_address_check', ''); data.append('locale', 'fr'); }
      const r = await fetch(url, { method: 'POST', body: data, headers: { Accept: 'application/json' }, mode: url.includes('formspree') ? 'cors' : 'no-cors' });
      if (r.type === 'opaque' || r.ok) { form.reset(); msg.textContent = okText; }
      else msg.textContent = "L'envoi a échoué. Écrivez-nous directement à agvcalvisson@gmail.com.";
    } catch (e) { msg.textContent = "L'envoi a échoué. Écrivez-nous directement à agvcalvisson@gmail.com."; }
  };
  document.querySelectorAll('form[data-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const type = f.dataset.form;
    send(f, config[type], type === 'contact' ? 'Merci pour votre message, nous vous répondrons rapidement.' : 'Merci, votre inscription est bien enregistrée.');
  }));

  // Année automatique dans le pied de page
  document.querySelectorAll('.year').forEach(y => y.textContent = new Date().getFullYear());
}
