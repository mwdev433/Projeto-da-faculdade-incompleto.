document.addEventListener('DOMContentLoaded', () => {
    
    // 1. ROLAGEM SUAVE
    const linksInternos = document.querySelectorAll('a[href^="#"]');
    linksInternos.forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });

    // 2. FAQ
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        if(question) { // Segurança para não dar erro se não houver FAQ
            question.addEventListener('click', () => {
                const isOpen = item.classList.contains('active');
                faqItems.forEach(i => i.classList.remove('active'));
                if (!isOpen) {
                    item.classList.add('active');
                }
            });
        }
    });

    // 3. EFEITO NO HEADER
    const header = document.querySelector('nav');
    window.addEventListener('scroll', () => {
        if (header) {
            if (window.scrollY > 50) {
                header.style.background = "rgba(11, 22, 22, 0.98)";
                header.style.boxShadow = "0 10px 30px rgba(0,0,0,0.3)";
                header.style.padding = "10px 0";
            } else {
                header.style.background = "rgba(11, 22, 22, 0.9)";
                header.style.boxShadow = "none";
                header.style.padding = "15px 0";
            }
        }
    });

    // --- AQUI FECHAMOS O DOMContentLoaded PARA AS FUNÇÕES GERAIS ---
});

// 4. CADASTRO (RF01) - Colocamos fora ou com verificação de existência
const formCadastro = document.getElementById('form-cadastro');

if (formCadastro) {
    formCadastro.addEventListener('submit', (e) => {
        e.preventDefault();

        const nome = document.getElementById('cad-nome').value;
        const email = document.getElementById('cad-email').value;
        const senha = document.getElementById('cad-senha').value;

        const usuario = { nome, email, senha };

        // Salva no LocalStorage
        localStorage.setItem('usuarioBD', JSON.stringify(usuario));

        const successMsg = document.getElementById('success-message');
        if (successMsg) successMsg.style.display = 'block';

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    });
}