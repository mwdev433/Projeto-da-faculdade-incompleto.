// --- 1. VARIÁVEIS GLOBAIS ---
let produtos = JSON.parse(localStorage.getItem('produtosBD')) || [];
let historico = JSON.parse(localStorage.getItem('historico_estoque')) || [];
let carrinho = [];

const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
const usuarioTipo = usuarioLogado ? usuarioLogado.cargo : (localStorage.getItem('usuarioTipo') || 'funcionario');
const planoAtivo = usuarioTipo === 'admin' ? 'enterprise' : (localStorage.getItem('usuarioPlano') || 'gratuito');
let meuGrafico = null;

// --- 2. FUNÇÕES DE SUPORTE ---
function atualizarContadorCarrinho() {
    const contadorElemento = document.getElementById('cart-count');
    if (!contadorElemento) return;
    const totalItens = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
    contadorElemento.innerText = totalItens;
    contadorElemento.style.display = "inline-block";
}

// --- 3. LÓGICA DE VENDA (PDV) ---
function adicionarAoCarrinho(id) {
    const produto = produtos.find(p => p.id == id); 
    if (!produto || produto.qtd <= 0) {
        mostrarAlertaCustomizado("Produto sem estoque disponível!");
        return;
    }

    const itemExistente = carrinho.find(item => item.id == id);
    if (itemExistente) {
        if (itemExistente.quantidade < produto.qtd) {
            itemExistente.quantidade++;
        } else {
            mostrarAlertaCustomizado("Quantidade máxima atingida.");
            return;
        }
    } else {
        carrinho.push({
            id: produto.id,
            nome: produto.nome,
            preco: produto.preco,
            quantidade: 1
        });
    }
    atualizarContadorCarrinho();
}
// === ATUALIZAÇÃO DA FUNÇÃO DE VENDA PARA USAR OS NOVOS MODAIS ===

async function finalizarPedido() {
    if (carrinho.length === 0) {
        mostrarAlertaCustomizado("O carrinho está vazio!");
        return;
    }

    const resposta = await mostrarConfirmacaoCustomizada("Deseja finalizar a venda?");

    if (resposta) {
        let totalVendaPedido = 0;

        carrinho.forEach(itemPedido => {
            const produtoEstoque = produtos.find(p => p.id == itemPedido.id);
            if (produtoEstoque) {
                // 1. Baixa no estoque
                produtoEstoque.qtd -= itemPedido.quantidade;

                // 2. Registra no histórico (AQUI ESTÁ A CHAVE)
                salvarHistorico(itemPedido.nome, 'Saída', itemPedido.quantidade);
                
                totalVendaPedido += (Number(itemPedido.preco) * itemPedido.quantidade);
            }
        });

        // 3. Salva Alterações
        localStorage.setItem('produtosBD', JSON.stringify(produtos));

        // 4. Limpa e Atualiza Interface
        carrinho = [];
        atualizarContadorCarrinho();
        renderizarTabela(); 
        atualizarRelatorioCaixa(); // Atualiza os cards imediatamente
        
        mostrarAlertaCustomizado(`Venda de R$ ${totalVendaPedido.toFixed(2)} finalizada com sucesso!`);
    }
}

function atualizarCardsResumo() {
    // 1. Recupera as vendas salvas
    const historicoVendas = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    const produtosEstoque = JSON.parse(localStorage.getItem('produtosBD')) || [];

    // 2. Calcula o Total de Itens no estoque físico
    const totalItensFisicos = produtosEstoque.reduce((acc, p) => acc + Number(p.qtd), 0);
    document.getElementById('total-itens').innerText = totalItensFisicos;

    // 3. Calcula o Fechamento do Dia (Exemplo simples)
    // Filtra apenas as ações de "Venda" realizadas hoje
    const hoje = new Date().toLocaleDateString();
    const vendasHoje = historicoVendas.filter(venda => 
        venda.acao.includes("Venda") && venda.data.includes(hoje)
    );

    // Aqui você precisaria ter o valor salvo no histórico para somar
    // Se não tiver, você pode calcular na hora da finalização
    let totalDinheiroHoje = 0;
    // ... lógica de soma ...

    document.getElementById('caixa-dia').innerText = `R$ ${totalDinheiroHoje.toFixed(2)}`;
}

function atualizarIndicadoresFinanceiros() {
    // 1. Puxa o histórico atualizado do banco local
    const historicoParaCalculo = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    const agora = new Date();
    
    let faturamentoDia = 0;
    let faturamentoSemana = 0;
    let faturamentoMes = 0;
    let lucroEstimado = 0;

    // 2. Define os marcos temporais (Hoje, 7 dias, 30 dias)
    const hojeInicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
    const seteDiasAtras = hojeInicio - (7 * 24 * 60 * 60 * 1000);
    const trintaDiasAtras = hojeInicio - (30 * 24 * 60 * 60 * 1000);

    historicoParaCalculo.forEach(venda => {
        // Verifica se é uma saída/venda para somar nos cards
        if (venda.acao === "Saída" || venda.acao === "Venda (PDV)") {
            const dataVenda = new Date(venda.data).getTime();
            const valorVenda = parseFloat(venda.valorTotal) || 0;
            const lucroVenda = parseFloat(venda.lucroGerado) || 0;

            // Soma nos períodos correspondentes
            if (dataVenda >= hojeInicio) faturamentoDia += valorVenda;
            if (dataVenda >= seteDiasAtras) faturamentoSemana += valorVenda;
            if (dataVenda >= trintaDiasAtras) faturamentoMes += valorVenda;
            
            lucroEstimado += lucroVenda;
        }
    });

    // 3. Função auxiliar para formatar em Reais (R$)
    const formatarMoeda = (valor) => {
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    // 4. ENVIA PARA OS CARDS DO SEU HTML (IDs: caixa-dia, caixa-semana, caixa-mes)
    if (document.getElementById('caixa-dia')) {
        document.getElementById('caixa-dia').innerText = formatarMoeda(faturamentoDia);
    }
    if (document.getElementById('caixa-semana')) {
        document.getElementById('caixa-semana').innerText = formatarMoeda(faturamentoSemana);
    }
    if (document.getElementById('caixa-mes')) {
        document.getElementById('caixa-mes').innerText = formatarMoeda(faturamentoMes);
    }
    if (document.getElementById('lucro-total')) {
        document.getElementById('lucro-total').innerText = formatarMoeda(lucroEstimado);
    }
}
// === MOTOR DE MODAIS CUSTOMIZADOS (SUBSTITUTOS DE CONFIRM/ALERT) ===

// Função que substitui o 'confirm()' nativo
function mostrarConfirmacaoCustomizada(mensagem, textoBotaoOk = "Confirmar") {
    return new Promise((resolve) => {
        // 1. Pega os elementos do DOM
        const modal = document.getElementById('custom-confirm-modal');
        const txtMensagem = document.getElementById('custom-confirm-message');
        const btnOk = document.getElementById('custom-confirm-ok');
        const btnCancelar = document.getElementById('custom-confirm-cancel');

        // 2. Preenche os textos
        txtMensagem.innerText = mensagem;
        btnOk.innerText = textoBotaoOk;

        // 3. Mostra o modal
        modal.style.display = 'flex';

        // 4. Cria funções de resposta (para limpar os listeners depois)
        function aoConfirmar() {
            fecharModalConfirmacao();
            resolve(true); // Retorna 'true' (Sim)
        }

        function aoCancelar() {
            fecharModalConfirmacao();
            resolve(false); // Retorna 'false' (Não)
        }

        // Função interna para fechar e limpar
        function fecharModalConfirmacao() {
            modal.style.display = 'none';
            // Remove os listeners para não acumular em cliques futuros
            btnOk.removeEventListener('click', aoConfirmar);
            btnCancelar.removeEventListener('click', aoCancelar);
        }

        // 5. Adiciona os ouvintes de clique
        btnOk.addEventListener('click', aoConfirmar);
        btnCancelar.addEventListener('click', aoCancelar);
    });
}

// Função que substitui o 'alert()' nativo (não precisa de Promise, pois não retorna valor)
function mostrarAlertaCustomizado(mensagem) {
    // 1. Pega os elementos do DOM
    const modal = document.getElementById('custom-alert-modal');
    const txtMensagem = document.getElementById('custom-alert-message');
    const btnOk = document.getElementById('custom-alert-ok');

    // 2. Preenche o texto
    txtMensagem.innerText = mensagem;

    // 3. Mostra o modal
    modal.style.display = 'flex';

    // 4. Função para fechar
    function aoFechar() {
        modal.style.display = 'none';
        btnOk.removeEventListener('click', aoFechar);
    }

    // 5. Adiciona o ouvinte de clique
    btnOk.addEventListener('click', aoFechar);
}

// --- 4. INICIALIZAÇÃO (Garante que o contador comece em 0 ao carregar) ---
document.addEventListener('DOMContentLoaded', () => {
    atualizarContadorCarrinho();
});

// === INICIALIZAÇÃO ÚNICA ===
document.addEventListener('DOMContentLoaded', () => {
    // 1. Segurança e Login (Se falhar aqui, nem carrega o resto)
    verificarLogin();
    verificarPermissoes();

    // 2. Carregar Preferências Visuais
    const temaSalvo = localStorage.getItem('temaEscuro');
    if (temaSalvo === 'claro') document.body.classList.add('light-mode');
    
    const corSalva = localStorage.getItem('temaCor');
    if (corSalva) document.documentElement.style.setProperty('--primary', corSalva);

    // 3. Inicialização de Dados e Interface
    atualizarData();
    renderizarTabela(); // Isso já calcula os avisos iniciais
    atualizarRelatorioCaixa();
    renderizarHistorico();

    // 4. Configurar Eventos de Formulário
    const form = document.getElementById('form-produto');
    if (form) {
        // Importante: remover listeners antigos para não duplicar salvamentos
        form.removeEventListener('submit', salvarProduto); 
        form.addEventListener('submit', salvarProduto);
    }
    
    console.log("Dashboard EstoqueIQ: Inicializado com sucesso.");
});
// === NAVEGAÇÃO ===
function navegar(tela, evento) {
    const secoes = ['secao-resumo', 'secao-produtos', 'secao-relatorios'];
    
    secoes.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    let secaoAlvo = `secao-${tela}`;
    if (tela === 'historico') secaoAlvo = 'secao-relatorios'; 
    
    const elAlvo = document.getElementById(secaoAlvo);
    if (elAlvo) elAlvo.style.display = 'block';

    document.querySelectorAll('#menu-lateral a').forEach(a => a.classList.remove('active'));
    
    if (evento && evento.currentTarget) {
        evento.currentTarget.classList.add('active');
    }

    // --- O QUE FOI ADICIONADO ABAIXO ---

    if (tela === 'resumo') {
        renderizarTabela();      
        atualizarRelatorioCaixa();
        // Garante que os avisos do topo do resumo atualizem
        if (typeof atualizarCardsProdutos === "function") atualizarCardsProdutos(); 
    } 
    else if (tela === 'relatorios' || tela === 'historico') {
        renderizarHistorico(); 
        atualizarRelatorioCaixa();
    } 
    else if (tela === 'produtos') {
        renderizarProdutos(); // Essa função já deve chamar atualizarCardsProdutos internamente
        if (typeof renderizarGrafico === "function") renderizarGrafico();
        // Reforço para garantir que os cards da tela de produtos carreguem
        if (typeof atualizarCardsProdutos === "function") atualizarCardsProdutos();
    }
}

// === GESTÃO DE CORES E TEMA (CONECTADO AO HTML) ===
function mudarCor(cor) {
    document.documentElement.style.setProperty('--primary', cor);
    localStorage.setItem('temaCor', cor);
    console.log("Tema atualizado para: " + cor);
}

function toggleDarkMode() {
    document.body.classList.toggle('light-mode');
    const modo = document.body.classList.contains('light-mode') ? 'claro' : 'escuro';
    localStorage.setItem('temaEscuro', modo);
}

// === GESTÃO DE PRODUTOS ===
// === GESTÃO DE PRODUTOS ===
function salvarProduto(e) {
    e.preventDefault(); 
    const id = document.getElementById('prod-id').value;

    if (!id && planoAtivo === 'gratuito' && produtos.length >= 50) {
        return alert("Limite atingido! Plano Gratuito permite 50 produtos.");
    }

    const novo = {
        id: id ? Number(id) : Date.now(),
        barcode: document.getElementById('prod-barcode').value,
        nome: document.getElementById('prod-nome').value,
        categoria: document.getElementById('prod-categoria').value,
        qtd: Number(document.getElementById('prod-qtd').value),
        custo: Number(document.getElementById('prod-custo').value) || 0, 
        preco: Number(document.getElementById('prod-preco').value),
        validade: document.getElementById('prod-validade').value 
    };

    if (id) {
        const i = produtos.findIndex(x => x.id == id);
        produtos[i] = novo;
    } else {
        produtos.push(novo);
        salvarHistorico(novo.nome, 'in', novo.qtd);
    }
    
    salvarDados(); 
    fecharModal();
    document.getElementById('form-produto').reset();
    
    // --- O QUE FALTAVA ESTÁ AQUI ---
    atualizarCardsProdutos(); // Atualiza os cards de Alerta e Vencimento
    renderizarProdutos();     // Garante que a lista de produtos na aba 'Produtos' atualize
    // ------------------------------

    atualizarRelatorioCaixa();
    renderizarHistorico();
    renderizarTabela();
}

function salvarDados() {
    localStorage.setItem('produtosBD', JSON.stringify(produtos)); 
}

function baixarBackup() {
    try {
        const dados = {
            produtos: JSON.parse(localStorage.getItem('produtosBD')) || [],
            historico: JSON.parse(localStorage.getItem('historico_estoque')) || [],
            config: {
                tema: localStorage.getItem('temaEscuro'),
                cor: localStorage.getItem('temaCor')
            },
            dataExportacao: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        link.href = url;
        link.download = `backup_estoque_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        console.log("Backup realizado com sucesso!");
    } catch (err) {
        console.error("Erro ao gerar backup:", err);
        alert("Erro ao gerar backup. Verifique o console.");
    }
}

function excluirProduto(id) {
    if (confirm("Tem certeza que deseja excluir este produto?")) {
        produtos = produtos.filter(p => p.id !== id);
        salvarDados();
        renderizarTabela();
        renderizarProdutos();
        atualizarRelatorioCaixa();
    }
}

function movimentar(id, tipo) {
    const p = produtos.find(x => x.id === id);
    if (!p) return;

    const qtd = Number(prompt(`Quantidade para ${tipo === 'in' ? 'Entrada' : 'Saída'}:`));
    
    if (qtd > 0) {
        if (tipo === 'out' && qtd > p.qtd) return alert("Estoque insuficiente");

        // Atualiza a quantidade no objeto do produto
        p.qtd = (tipo === 'in') ? p.qtd + qtd : p.qtd - qtd;

        // --- AQUI ESTÁ A CORREÇÃO ---
        // Passamos o nome, o tipo e a quantidade para a função que grava o histórico
        salvarHistorico(p.nome, tipo, qtd); 

        salvarDados(); // Salva o array de produtos atualizado
        renderizarTabela();
        renderizarProdutos();
        
        // Recalcula os cards de dinheiro imediatamente
        atualizarRelatorioCaixa(); 
    }
}

function salvarHistorico(nome, tipo, qtd) {
    let logs = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    // CORREÇÃO: Usar 'produtosBD' que é sua chave correta
    let listaProdutos = JSON.parse(localStorage.getItem('produtosBD')) || [];
    const produtoObj = listaProdutos.find(p => p.nome === nome);
    
    const precoVenda = produtoObj ? parseFloat(produtoObj.preco) : 0;
    const precoCusto = produtoObj ? parseFloat(produtoObj.custo) : 0;
    const quantidade = parseInt(qtd);

    const novoRegistro = {
        data: new Date().toISOString(),
        item: nome,
        acao: (tipo === 'Saída' || tipo === 'out') ? 'Saída' : 'Entrada',
        quantidade: quantidade,
        valorTotal: (tipo === 'Saída' || tipo === 'out') ? (quantidade * precoVenda) : 0,
        lucroGerado: (tipo === 'Saída' || tipo === 'out') ? (precoVenda - precoCusto) * quantidade : 0
    };

    logs.unshift(novoRegistro);
    localStorage.setItem('historico_estoque', JSON.stringify(logs.slice(0, 100)));
}

function atualizarRelatorioCaixa() {
    const logs = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    const agora = new Date();
    
    // Criamos uma variável para o faturamento total acumulado
    let totalDia = 0, totalSemana = 0, totalMes = 0, lucroTotal = 0, faturamentoTotalGeral = 0;

    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
    const umaSemanaAtras = hoje - (7 * 24 * 60 * 60 * 1000);
    const umMesAtras = hoje - (30 * 24 * 60 * 60 * 1000);

    logs.forEach(log => {
        // Verifica se é Saída ou Venda (PDV)
        if (log.acao === 'Saída' || log.acao === 'Venda (PDV)') {
            const dataLog = new Date(log.data).getTime();
            const valor = parseFloat(log.valorTotal) || 0;
            const lucro = parseFloat(log.lucroGerado) || 0;

            // 1. Soma no faturamento acumulado de todo o histórico
            faturamentoTotalGeral += valor;

            // 2. Filtros de tempo para os cards do topo
            if (dataLog >= hoje) totalDia += valor;
            if (dataLog >= umaSemanaAtras) totalSemana += valor;
            if (dataLog >= umMesAtras) totalMes += valor;
            
            lucroTotal += lucro;
        }
    });

    const f = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    // --- ATUALIZAÇÃO DOS CAMPOS ---

    // Cards do Topo (Resumo)
    if(document.getElementById('caixa-dia')) document.getElementById('caixa-dia').innerText = f(totalDia);
    if(document.getElementById('caixa-semana')) document.getElementById('caixa-semana').innerText = f(totalSemana);
    if(document.getElementById('caixa-mes')) document.getElementById('caixa-mes').innerText = f(totalMes);
    if(document.getElementById('lucro-total')) document.getElementById('lucro-total').innerText = f(lucroTotal);

    // Card da Seção de Relatórios (O que estava zerado)
    // Verifique se o ID no seu HTML é 'relatorio-total-vendas'. Se for outro, troque abaixo:
    const campoRelatorio = document.getElementById('relatorio-total-vendas');
    if(campoRelatorio) {
        campoRelatorio.innerText = f(faturamentoTotalGeral);
    }
}
function atualizarLucro() {
    const elementoLucro = document.getElementById('lucro-total');
    if (!elementoLucro) return;

    const logs = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    
    // Soma o lucro apenas das vendas realizadas
    const lucroRealizado = logs.reduce((acc, log) => {
        if (log.acao === 'Saída' || log.acao === 'Venda (PDV)') {
            return acc + (Number(log.lucroGerado) || 0);
        }
        return acc;
    }, 0);

    elementoLucro.innerText = lucroRealizado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function renderizarTabela(lista = produtos) {
    const corpo = document.getElementById('corpo-tabela');
    if (!corpo) return;
    corpo.innerHTML = "";
    let totalAvisos = 0;

    lista.forEach(p => {
        const alerta = calcularAlertas(p); 
        if (alerta.count > 0 || p.qtd < 5) totalAvisos++;

        // Botões de administração (Editar/Excluir)
        const botoesAdmin = usuarioTipo === 'admin' ? `
            <button class="btn-edit" onclick="abrirModal(${p.id})">✏️</button>
            <button class="btn-delete" onclick="excluirProduto(${p.id})">🗑️</button>
        ` : '';

        corpo.innerHTML += `
            <tr>
                <td>${p.barcode || '---'}</td>
                <td><strong>${p.nome}</strong></td>
                <td><span class="tag-categoria">${p.categoria}</span></td>
                <td class="${p.qtd < 5 ? 'alert' : ''}">${p.qtd}</td>
                <td><span class="${alerta.classe}">${p.validade ? p.validade.split('-').reverse().join('/') : '---'}</span></td>
                <td>R$ ${Number(p.preco).toFixed(2)}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-mov out" onclick="adicionarAoCarrinho(${p.id})" title="Vender" style="background: #6366f1;">🛒</button>
                        
                        <button class="btn-mov in" onclick="movimentar(${p.id}, 'in')">+</button>
                        <button class="btn-mov out" onclick="movimentar(${p.id}, 'out')">-</button>
                        ${botoesAdmin}
                    </div>
                </td>
            </tr>
        `;
    });

    if(document.getElementById('total-itens')) document.getElementById('total-itens').innerText = lista.reduce((a, b) => a + Number(b.qtd), 0);
    if(document.getElementById('total-avisos')) document.getElementById('total-avisos').innerText = totalAvisos;
}

function renderizarProdutos() {
    const corpoTabela = document.getElementById('corpo-tabela-produtos');
    if (!corpoTabela) return;
    corpoTabela.innerHTML = "";
    const isAdmin = (usuarioTipo === 'admin');

    produtos.forEach((produto) => {
        const tr = document.createElement('tr');
        const classeEstoque = produto.qtd < 5 ? 'alert' : '';
        const botoesAcao = isAdmin ? `
            <button onclick="abrirModal(${produto.id})" class="btn-edit">✏️</button>
            <button onclick="excluirProduto(${produto.id})" class="btn-delete">🗑️</button>
        ` : `<span style="color: #64748b; font-size: 11px;">Apenas visualização</span>`;
        tr.innerHTML = `
            <td>
                <div style="display: flex; flex-direction: column;">
                    <strong>${produto.nome}</strong>
                    <small style="color: #64748b; font-size: 10px;">${produto.barcode || 'S/N'}</small>
                </div>
            </td>
            <td class="${classeEstoque}"><strong>${produto.qtd}</strong> un</td>
            <td>${botoesAcao}</td>
        `;
        corpoTabela.appendChild(tr);
    });
    atualizarCardsProdutos();
}


// === ATUALIZAÇÃO UNIFICADA DOS CARDS DE PRODUTOS (ESTOQUEIQ) ===
function atualizarCardsProdutos() {
    // Buscamos sempre a versão mais recente do banco para garantir sincronia total
    const listaAtual = JSON.parse(localStorage.getItem('produtosBD')) || [];
    
    // Elementos da seção "Produtos"
    const elementoTotal = document.getElementById('prod-total');
    const elementoAlerta = document.getElementById('prod-alerta');
    const elementoVencendo = document.getElementById('prod-vencendo');

    // Elementos da seção "Resumo" (Dashboard Inicial)
    const elementoTotalResumo = document.getElementById('total-itens');
    const elementoAvisosResumo = document.getElementById('total-avisos');

    // 1. Cálculo Individual: Alerta de Estoque Baixo (Menos de 5 unidades)
    const qtdBaixo = listaAtual.filter(p => Number(p.qtd) < 5).length;

    // 2. Cálculo Individual: Alerta de Vencimento (Próximos 7 dias ou Vencidos)
    const totalVencendo = listaAtual.filter(p => {
        if (!p.validade) return false;
        const alerta = calcularAlertas(p); 
        return alerta.classe === 'alerta-validade' || alerta.classe === 'vencido';
    }).length;

    // 3. Lógica Unificada para o Resumo: Contar PRODUTOS com problemas (sem duplicar)
    const produtosComProblema = listaAtual.filter(p => {
        const baixo = Number(p.qtd) < 5;
        const alertaData = calcularAlertas(p);
        const venci = alertaData.classe === 'alerta-validade' || alertaData.classe === 'vencido';
        
        return baixo || venci; // Se tiver qualquer um dos problemas, conta como 1
    }).length;

    // --- ATUALIZAÇÃO DA SEÇÃO PRODUTOS ---
    if (elementoTotal) elementoTotal.innerText = listaAtual.length;

    if (elementoAlerta) {
        elementoAlerta.innerText = qtdBaixo;
        if(elementoAlerta.parentElement) {
            elementoAlerta.parentElement.style.borderColor = qtdBaixo > 0 ? "#f87171" : "rgba(255,255,255,0.1)";
        }
    }

    if (elementoVencendo) {
        elementoVencendo.innerText = totalVencendo;
        if(elementoVencendo.parentElement) {
            if (totalVencendo > 0) {
                elementoVencendo.parentElement.style.borderColor = "#fbbf24";
                elementoVencendo.style.color = "#fbbf24";
            } else {
                elementoVencendo.parentElement.style.borderColor = "rgba(255,255,255,0.1)";
                elementoVencendo.style.color = "#26d0b3";
            }
        }
    }

    // --- ATUALIZAÇÃO DA SEÇÃO RESUMO (DASHBOARD) ---
    if (elementoTotalResumo) {
        elementoTotalResumo.innerText = listaAtual.length;
    }

    if (elementoAvisosResumo) {
        // Agora exibe a contagem única de produtos problemáticos
        elementoAvisosResumo.innerText = produtosComProblema;
        
        if (produtosComProblema > 0) {
            elementoAvisosResumo.classList.add('alert');
            elementoAvisosResumo.style.color = "#f87171";
        } else {
            elementoAvisosResumo.classList.remove('alert');
            elementoAvisosResumo.style.color = "inherit";
        }
    }
}

// Variável global para controle do gráfico

function renderizarGrafico() {
    const ctx = document.getElementById('graficoProdutos');
    if (!ctx) return;
    
    // Limpa o gráfico anterior para não sobrepor dados
    if (meuGrafico) meuGrafico.destroy();
    
    const logs = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    const hoje = new Date();
    const vendasPorDia = {};

    // Gera os últimos 7 dias com valor 0 para o gráfico não vir vazio
    for (let i = 6; i >= 0; i--) {
        const data = new Date(hoje);
        data.setDate(hoje.getDate() - i);
        const label = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        vendasPorDia[label] = 0;
    }

    // Processa os logs (Saídas/Vendas)
    logs.forEach(({ acao, data, quantidade }) => {
        if (acao === 'Saída' || acao === 'Venda (PDV)' || acao === 'out') {
            const dataFormatada = new Date(data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            if (vendasPorDia.hasOwnProperty(dataFormatada)) {
                vendasPorDia[dataFormatada] += Number(quantidade);
            }
        }
    });

    const corPrimaria = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#26d0b3';

    meuGrafico = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(vendasPorDia),
            datasets: [{
                label: 'Unidades Vendidas',
                data: Object.values(vendasPorDia),
                backgroundColor: corPrimaria,
                borderRadius: 8
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { 
                y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.1)' } },
                x: { grid: { display: false } }
            },
            plugins: { legend: { display: false } } 
        }
    });
}

// === 3. INICIALIZAÇÃO E EVENTOS ===
document.addEventListener('DOMContentLoaded', () => {
    // Carrega tudo ao abrir a página
    atualizarCardsProdutos();
    renderizarGrafico();
    
    // Se você tiver uma função de salvar produto, chame atualizarCardsProdutos() 
    // dentro dela após o localStorage.setItem
});

// === UTILITÁRIOS CORRIGIDOS ===
function calcularAlertas(p) {
    if (!p.validade) return { classe: '', count: 0 };

    // 1. Criamos a data de hoje zerando as horas para uma comparação justa
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    // 2. IMPORTANTE: Quebramos a string da validade para evitar erro de fuso horário (UTC)
    // Isso garante que '2026-03-31' seja lido exatamente como dia 31 no seu PC.
    const partes = p.validade.split('-'); 
    const dataValidade = new Date(partes[0], partes[1] - 1, partes[2]);

    // 3. Cálculo da diferença em dias inteiros
    const diffTempo = dataValidade.getTime() - hoje.getTime();
    const diffDias = Math.ceil(diffTempo / (1000 * 60 * 60 * 24));

    // 4. Lógica de retorno das classes
    if (diffDias < 0) {
        return { classe: 'vencido', count: 1 };
    } 
    // Se estiver entre hoje e daqui a 7 dias
    if (diffDias <= 7) {
        return { classe: 'alerta-validade', count: 1 };
    }

    return { classe: '', count: 0 };
}

function abrirModal(id = null) {
    document.getElementById('modal-produto').style.display = 'flex';
    document.getElementById('form-produto').reset();
    if (id) {
        const p = produtos.find(x => x.id == id);
        document.getElementById('modal-titulo').innerText = "Editar Produto";
        document.getElementById('prod-id').value = p.id;
        document.getElementById('prod-barcode').value = p.barcode;
        document.getElementById('prod-nome').value = p.nome;
        document.getElementById('prod-categoria').value = p.categoria;
        document.getElementById('prod-qtd').value = p.qtd;
        document.getElementById('prod-preco').value = p.preco;
        document.getElementById('prod-custo').value = p.custo || 0;
        document.getElementById('prod-validade').value = p.validade;
    } else {
        document.getElementById('modal-titulo').innerText = "Novo Produto";
        document.getElementById('prod-id').value = "";
    }
}

function renderizarHistorico() {
    const corpo = document.getElementById('corpo-historico');
    if (!corpo) return;
    const logs = JSON.parse(localStorage.getItem('historico_estoque')) || [];
    
    corpo.innerHTML = logs.map(log => {
        // Fallback para datas e quantidades antigas não quebrarem a tela
        const dataParaExibir = log.dataExibicao || (log.data ? new Date(log.data).toLocaleString('pt-BR') : "---");
        const qtdParaExibir = log.quantidade || log.qtd || 0;

        return `
            <tr>
                <td style="padding: 12px;">${dataParaExibir}</td>
                <td style="padding: 12px;">${log.item}</td>
                <td style="padding: 12px; color: ${ (log.acao === 'Entrada' || log.acao === 'in') ? '#26d0b3' : '#f87171'}; font-weight: bold;">
                    ${log.acao.toUpperCase()}
                </td>
                <td style="padding: 12px;">${qtdParaExibir} unid.</td>
            </tr>
        `;
    }).join('');
}

function verificarLogin() {
    // 1. Checa a trava de segurança simples
    if (localStorage.getItem('isLogado') !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    // 2. Busca o objeto do usuário (o jeito mais seguro)
    const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
    
    // 3. Pega o nome: tenta do objeto, se não der, tenta da chave solta, se não, usa 'Usuário'
    const nome = usuarioLogado?.nome || localStorage.getItem('usuarioNome') || "Usuário";
    
    if(document.getElementById('boas-vindas')) {
        document.getElementById('boas-vindas').innerText = `Olá, ${nome}! 👋`;
    }
}

function verificarPermissoes() {
    // Pegamos o cargo de onde ele estiver disponível
    const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
    const cargo = usuarioLogado?.cargo || localStorage.getItem('usuarioTipo') || 'funcionario';
    
    const isAdmin = (cargo === 'admin');

    // Aplica a trava visual
    document.querySelectorAll('.somente-admin').forEach(el => {
        // Se for link na sidebar, usa flex, se for botão ou card, usa block
        const displayPadrao = el.tagName === 'A' ? 'flex' : 'block';
        el.style.display = isAdmin ? displayPadrao : 'none';
    });

    // Esconde o lucro se não for admin
    const lucroCard = document.querySelector('.stat-card.financeiro #lucro-total')?.parentElement;
    if (lucroCard && !isAdmin) {
        lucroCard.style.display = 'none';
    }
}

// Chame a função sempre que a página carregar
window.onload = function() {
    verificarPermissoes();
    // outras funções de início...
};

function gerarRelatorioPDF() {
    // Isso aciona a impressão do navegador, que permite "Salvar como PDF"
    // Mantendo todo o seu layout e cores!
    window.print();
}


function iniciarScanner() {
    // Exibe o container da câmera
    const container = document.getElementById('scanner-container');
    container.style.display = 'flex';

    Quagga.init({
        inputStream: {
            name: "Live",
            type: "LiveStream",
            target: document.querySelector('#interactive'),
            constraints: {
                facingMode: "environment" // Força câmera traseira no celular
            },
        },
        decoder: {
            readers: ["ean_reader", "code_128_reader", "code_39_reader"]
        }
    }, function(err) {
        if (err) {
            console.error("Erro Quagga:", err);
            alert("Erro ao acessar a câmera. Verifique as permissões ou use HTTPS/Localhost.");
            container.style.display = 'none';
            return;
        }
        Quagga.start();
    });

    // Quando um código é lido com sucesso
    Quagga.onDetected(function(data) {
        const codigoIdentificado = data.codeResult.code;
        
        // Preenche o input do seu formulário (ID: prod-barcode)
        const inputBarcode = document.getElementById('prod-barcode');
        if (inputBarcode) {
            inputBarcode.value = codigoIdentificado;
            
            // Feedback visual rápido no input
            inputBarcode.style.borderColor = "#26d0b3";
            
            // Fecha o scanner automaticamente
            pararScanner();
        }
    });
}

function pararScanner() {
    Quagga.stop();
    document.getElementById('scanner-container').style.display = 'none';
}

// === SISTEMA DE BUSCA CORRIGIDO ===
function filtrarProdutos() {
    // Identifica qual campo de busca disparou o evento e qual tabela deve ser filtrada
    const buscaResumo = document.getElementById('input-busca');
    const buscaEstoque = document.getElementById('busca-estoque');
    
    // Pega o termo de busca (prioriza o que não estiver vazio)
    const termo = (buscaResumo?.value || buscaEstoque?.value || "").toLowerCase();

    // Filtra as duas tabelas simultaneamente para garantir que ambas funcionem
    const tabelas = ['corpo-tabela', 'corpo-tabela-produtos'];

    tabelas.forEach(idTabela => {
        const tabela = document.getElementById(idTabela);
        if (!tabela) return;

        const linhas = tabela.getElementsByTagName('tr');

        for (let i = 0; i < linhas.length; i++) {
            // Pega o texto da linha (geralmente Nome do Produto ou Código)
            const textoLinha = linhas[i].textContent.toLowerCase();
            
            if (textoLinha.includes(termo)) {
                linhas[i].style.display = "";
            } else {
                linhas[i].style.display = "none";
            }
        }
    });
}


function fecharModal() { document.getElementById('modal-produto').style.display = 'none'; }
function atualizarData() { if(document.getElementById('data-atual')) document.getElementById('data-atual').innerText = new Date().toLocaleDateString(); }
function sair() { localStorage.clear(); window.location.href = 'index.html'; }