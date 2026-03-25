document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();

    // 1. Pega os dados digitados no formulário
    const emailDigitado = document.getElementById('username').value.trim();
    const senhaDigitada = document.getElementById('password').value;
    const cargoSelecionado = document.getElementById('user-role').value;

    // 2. Busca os dados salvos no LocalStorage (conforme seu cadastro)
    const emailSalvo = localStorage.getItem('usuarioRegistrado'); 
    const senhaSalva = localStorage.getItem('senhaRegistrada');
    const nomeSalvo = localStorage.getItem('usuarioNome');

    // 3. Validação de Credenciais
    if (emailSalvo && emailDigitado === emailSalvo && senhaDigitada === senhaSalva) {
        
        // SALVA SESSÃO: Define que o usuário entrou e qual seu cargo (RF08)
        localStorage.setItem('isLogado', 'true');
        localStorage.setItem('usuarioAtivo', nomeSalvo);
        localStorage.setItem('usuarioTipo', cargoSelecionado); 

        // 4. FEEDBACK VISUAL: Em vez de alert(), usa o elemento de sucesso
        const aviso = document.getElementById('msg-sucesso-login');
        if (aviso) {
            aviso.style.display = 'block'; // Mostra a faixa verde
        }

        // 5. REDIRECIONAMENTO: Aguarda 2 segundos e vai para o Dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);

    } else {
        // Caso erre, ainda mantemos o alerta ou você pode criar um aviso de erro similar
        alert("E-mail ou senha incorretos. Verifique seus dados!");
    }
});