// Aguarda o carregamento do HTML
document.addEventListener('DOMContentLoaded', () => {
    const infoPlano = document.getElementById('info-plano');
    const btnFinalizar = document.getElementById('btn-finalizar');
    const formulario = document.getElementById('formulario-pagamento');
    const loadingArea = document.getElementById('loading-area');

    // 1. Recupera o plano que o usuário clicou na página de planos
    // Se não houver nada, define 'premium' como padrão para teste
    const planoEscolhido = localStorage.getItem('plano_pendente') || 'premium';

    // 2. Atualiza o texto na tela para o usuário saber o que está pagando
    if (infoPlano) {
        infoPlano.innerText = `Você está assinando o Plano ${planoEscolhido.toUpperCase()}`;
    }

    // 3. Lógica do clique no botão de pagar
    if (btnFinalizar) {
        btnFinalizar.addEventListener('click', () => {
            // Esconde o formulário e mostra o carregamento
            formulario.style.display = 'none';
            loadingArea.classList.remove('hidden');
            loadingArea.style.display = 'block';

            // 4. Simulação de processamento bancário (3 segundos)
            setTimeout(() => {
                // ATIVAÇÃO DO PLANO NO SISTEMA
                localStorage.setItem('usuarioPlano', planoEscolhido);
                
                // Atualiza também o objeto do usuário logado (se existir)
                const usuario = JSON.parse(localStorage.getItem('usuarioLogado'));
                if (usuario) {
                    usuario.plano = planoEscolhido;
                    localStorage.setItem('usuarioLogado', JSON.stringify(usuario));
                }

                // Limpa a pendência de escolha
                localStorage.removeItem('plano_pendente');

                alert("Pagamento Aprovado! Agora você tem acesso total aos recursos " + planoEscolhido.toUpperCase());
                
                // Redireciona para o Dashboard já logado e com plano ativo
                window.location.href = 'dashboard.html';
            }, 3000);
        });
    }
});