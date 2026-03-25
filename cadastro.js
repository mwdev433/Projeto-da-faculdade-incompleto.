document.getElementById('registro-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    // 1. Mostra o aviso verde de sucesso (Aquele do seu print!)
    const aviso = document.getElementById('mensagem-sucesso');
    if (aviso) {
        aviso.style.display = 'block';
    }

    // 2. Captura e salva os dados no navegador
    const nome = document.getElementById('reg-nome').value;
    const email = document.getElementById('reg-email').value;
    const senha = document.getElementById('reg-senha').value;

    localStorage.setItem('usuarioNome', nome);
    localStorage.setItem('usuarioRegistrado', email);
    localStorage.setItem('senhaRegistrada', senha);

    // 3. Aguarda 2 segundos para você ver a mensagem e redireciona
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 2000);
});