import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js';
import { doc, getDoc, getFirestore } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
import { firebaseConfig } from '../sorteio/assets/js/firebase-config.js';

const match = location.pathname.match(/^\/encurtador\/([A-Za-z0-9]{3})\/?$/);
const title = document.querySelector('#page-title');
const message = document.querySelector('#page-message');
const openLink = document.querySelector('#open-link');
const cancelRedirect = document.querySelector('#cancel-redirect');

function showError(heading, details) {
  title.textContent = heading;
  message.textContent = details;
  openLink.hidden = true;
  cancelRedirect.hidden = true;
}

if (!match) {
  showError('Página não encontrada.', 'O endereço que você tentou abrir não existe.');
} else {
  const firebase = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const db = getFirestore(firebase);
  try {
    const snapshot = await getDoc(doc(db, 'shortLinks', match[1]));
    if (!snapshot.exists()) {
      showError('Link não encontrado.', 'Confira se o endereço foi digitado corretamente.');
    } else {
      const destination = new URL(snapshot.data().url);
      if (!['http:', 'https:'].includes(destination.protocol)) {
        showError('Destino inválido.', 'O endereço de destino deste link não é válido.');
      } else {
        // Exiba a opção manual antes de tentar o redirecionamento, inclusive em TVs.
        openLink.href = destination.href;
        openLink.hidden = false;
        title.textContent = 'Link encontrado.';
        message.textContent = 'Você será redirecionado automaticamente. Se não funcionar, selecione “Abrir link” abaixo.';
        // Permita que navegadores de TV cancelem o redirecionamento e usem o botão manual.
        cancelRedirect.hidden = false;
        const redirectTimer = setTimeout(() => {
          try {
            location.replace(destination.href);
          } catch (error) {
            console.warn('Redirecionamento automático indisponível:', error);
            title.textContent = 'Abra pelo botão abaixo.';
            message.textContent = 'O redirecionamento automático não funcionou neste navegador.';
          }
        }, 8000);
        cancelRedirect.addEventListener('click', () => {
          clearTimeout(redirectTimer);
          cancelRedirect.hidden = true;
          title.textContent = 'Pronto para abrir.';
          message.textContent = 'Selecione “Abrir link” para acessar o destino quando quiser.';
        }, { once: true });
      }
    }
  } catch (error) {
    console.error('Falha ao consultar link curto:', error);
    showError('Não foi possível abrir o link.', 'Aguarde um instante e tente novamente.');
  }
}
