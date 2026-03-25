document.addEventListener('DOMContentLoaded', () => {
    const recoveryForm = document.getElementById('recovery-form');

    if (recoveryForm) {
        recoveryForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const emailDigitado = document.getElementById('recovery-email').value;
            
            // Busca o usuário que foi salvo anteriormente no LocalStorage
            const usuarioBD = JSON.parse(localStorage.getItem('usuarioBD'));

            // Verifica se o e-mail existe na "base de dados" local
            if (usuarioBD && usuarioBD.email === emailDigitado) {
                // Simulação de envio de e-mail para o RF01
                alert(`Solicitação enviada!\n\nUm link de recuperação foi enviado para: ${emailDigitado}\n\n(Nota de teste: Sua senha atual é "${usuarioBD.senha}")`);
                
                // Redireciona de volta para a tela de login que você já tem
                window.location.href = 'cadastro2.html';
            } else {
                // Caso o e-mail não seja encontrado
                alert('E-mail não encontrado. Verifique se digitou corretamente ou crie uma nova conta.');
            }
        });
    }
});