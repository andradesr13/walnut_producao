import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import './App.css'

const DATA_ATUAL = () => {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

const FORM_FERVURA_INICIAL = {
  data_batelada: DATA_ATUAL(),
  codigo: '',
  produto_id: '',
  tanque_id: '',
  volume_pre_fervura: '',
  densidade_pre_fervura: '',
  volume_pos_fervura: '',
  densidade_pos_fervura: '',
  observacao: ''
}

const FORM_TANQUE_INICIAL = {
  tanque_id: '',
  volume_final: '',
  densidade_final: '',
  foto_nivel: null,
  foto_refratometro: null,
  observacao: ''
}

function novaFiltragem(numero = 1, volumeInicial = '') {
  return {
    numero_filtragem: numero,
    volume_tanque_inicial: volumeInicial ?? '',
    volume_tanque_final: '',
    volume_f5_inicial: '',
    volume_f5_final: '',
    posicao_f5_inicial: '',
    posicao_f5_final: '',
    teve_envase: false,
    observacao: ''
  }
}

function App() {
  const [sessao, setSessao] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [carregandoDados, setCarregandoDados] = useState(false)

  const [instalacaoPWA, setInstalacaoPWA] = useState(null)

  useEffect(() => {
    function capturarInstalacao(evento) {
      evento.preventDefault()
      setInstalacaoPWA(evento)
    }

    window.addEventListener(
      'beforeinstallprompt',
      capturarInstalacao
    )

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        capturarInstalacao
      )
    }
  }, [])

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroLogin, setErroLogin] = useState('')
  const [entrando, setEntrando] = useState(false)

  const [tela, setTela] = useState('inicio')

  const [produtos, setProdutos] = useState([])
  const [tanques, setTanques] = useState([])
  const [bateladas, setBateladas] = useState([])
  const [fervuras, setFervuras] = useState([])
  const [registrosTanque, setRegistrosTanque] = useState([])
  const [filtragensRegistradas, setFiltragensRegistradas] = useState([])

  const [formFervura, setFormFervura] = useState(
    FORM_FERVURA_INICIAL
  )

  const [formTanque, setFormTanque] = useState(
    FORM_TANQUE_INICIAL
  )

  const [filtragens, setFiltragens] = useState([
    novaFiltragem(1)
  ])

  const [tanqueFiltragemId, setTanqueFiltragemId] =
    useState('')

  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [tipoMensagem, setTipoMensagem] =
    useState('sucesso')

  useEffect(() => {
    let ativo = true

    async function iniciar() {
      const {
        data: { session }
      } = await supabase.auth.getSession()

      if (ativo) {
        setSessao(session)
        setCarregando(false)
      }
    }

    iniciar()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (ativo) {
          setSessao(session)
          setCarregando(false)
        }
      }
    )

    return () => {
      ativo = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (sessao) {
      carregarDados()
    } else {
      limparDados()
    }
  }, [sessao])

  function limparDados() {
    setProdutos([])
    setTanques([])
    setBateladas([])
    setFervuras([])
    setRegistrosTanque([])
    setFiltragensRegistradas([])
  }

  function mostrarMensagem(
    texto,
    tipo = 'sucesso'
  ) {
    setMensagem(texto)
    setTipoMensagem(tipo)
  }

  function limparMensagem() {
    setMensagem('')
    setTipoMensagem('sucesso')
  }

  async function carregarDados() {
    setCarregandoDados(true)

    try {
      const [
        produtosResponse,
        tanquesResponse,
        bateladasResponse,
        fervurasResponse,
        registrosTanqueResponse,
        filtragensResponse
      ] = await Promise.all([
        supabase
          .from('produtos')
          .select('*')
          .eq('ativo', true)
          .order('nome'),

        supabase
          .from('tanques_cadastro')
          .select('*')
          .eq('ativo', true)
          .order('nome'),

        supabase
          .from('bateladas')
          .select('*')
          .order('data_batelada', {
            ascending: false
          })
          .order('created_at', {
            ascending: false
          }),

        supabase
          .from('fervuras')
          .select('*')
          .order('created_at', {
            ascending: false
          }),

        supabase
          .from('tanques')
          .select('*')
          .order('created_at', {
            ascending: false
          }),

        supabase
          .from('filtragens')
          .select('*')
          .order('created_at', {
            ascending: false
          })
      ])

      const respostas = [
        produtosResponse,
        tanquesResponse,
        bateladasResponse,
        fervurasResponse,
        registrosTanqueResponse,
        filtragensResponse
      ]

      const erro = respostas.find(
        resposta => resposta.error
      )

      if (erro?.error) {
        throw erro.error
      }

      setProdutos(produtosResponse.data || [])
      setTanques(tanquesResponse.data || [])
      setBateladas(bateladasResponse.data || [])
      setFervuras(fervurasResponse.data || [])
      setRegistrosTanque(
        registrosTanqueResponse.data || []
      )
      setFiltragensRegistradas(
        filtragensResponse.data || []
      )
    } catch (erro) {
      console.error(erro)

      mostrarMensagem(
        'Erro ao carregar os dados: ' +
          (erro.message || 'erro desconhecido'),
        'erro'
      )
    } finally {
      setCarregandoDados(false)
    }
  }

  function alterarFervura(campo, valor) {
    setFormFervura(atual => ({
      ...atual,
      [campo]: valor
    }))
  }

  function alterarTanque(campo, valor) {
    setFormTanque(atual => ({
      ...atual,
      [campo]: valor
    }))
  }

  function alterarFiltragem(
    numero,
    campo,
    valor
  ) {
    setFiltragens(atuais =>
      atuais.map(filtragem =>
        filtragem.numero_filtragem === numero
          ? {
              ...filtragem,
              [campo]: valor
            }
          : filtragem
      )
    )
  }

  /*
   * =====================================================
   * CONVERSÕES E FÓRMULAS
   * =====================================================
   */

  function sgParaPlato(sg) {
    const valor = Number(sg)

    if (
      !valor ||
      valor < 1000 ||
      !Number.isFinite(valor)
    ) {
      return null
    }

    /*
     * Conversão aproximada de SG para °P.
     *
     * °P ≈ (SG - 1000) / 4
     */
    return (valor - 1000) / 4
  }

  function calcularEvaporacaoValores(
    volumeInicial,
    volumeFinal
  ) {
    const inicial = Number(volumeInicial)
    const final = Number(volumeFinal)

    if (
      !Number.isFinite(inicial) ||
      !Number.isFinite(final) ||
      inicial <= 0 ||
      final <= 0
    ) {
      return null
    }

    /*
     * Fórmula definida pelo usuário:
     *
     * (Volume início / Volume final) - 1
     *
     * Como o resultado é mostrado em %, multiplicamos
     * por 100.
     */
    return (
      (inicial / final - 1) *
      100
    )
  }

  function calcularEvaporacao() {
    return calcularEvaporacaoValores(
      formFervura.volume_pre_fervura,
      formFervura.volume_pos_fervura
    )
  }

  function calcularEficienciaMosturaValores(
    volumeInicio,
    densidadeInicio
  ) {
    const volume = Number(volumeInicio)
    const sg = Number(densidadeInicio)

    if (
      !Number.isFinite(volume) ||
      volume <= 0 ||
      !Number.isFinite(sg) ||
      sg < 1000
    ) {
      return null
    }

    const plato = sgParaPlato(sg)

    if (
      plato === null ||
      !Number.isFinite(plato)
    ) {
      return null
    }

    /*
     * Fórmula definida pelo usuário:
     *
     * (Volume início fervura × °P início fervura)
     * / (247,75 / 100)
     *
     * Isso produz diretamente o valor percentual.
     *
     * Exemplo:
     * 2100 L × 10 °P / 2,4775 = 8476,28
     *
     * Como a eficiência é expressa em percentual,
     * dividimos o resultado por 100.
     *
     * Resultado:
     * 84,76%
     *
     * Forma equivalente e mais simples:
     *
     * (Volume × °P) / 247,75
     */
    return (
      (volume * plato) /
      247.75
    )
  }

  function calcularEficienciaMostura() {
    return calcularEficienciaMosturaValores(
      formFervura.volume_pre_fervura,
      formFervura.densidade_pre_fervura
    )
  }

  function calcularVolumeFiltradoTanque(
    tanqueId
  ) {
    const registros =
      filtragensDoTanque(tanqueId)

    return registros.reduce(
      (total, registro) => {
        const inicial = Number(
          registro.volume_tanque_inicial
        )

        const final = Number(
          registro.volume_tanque_final
        )

        if (
          !Number.isFinite(inicial) ||
          !Number.isFinite(final) ||
          final < inicial
        ) {
          return total
        }

        return (
          total +
          (final - inicial)
        )
      },
      0
    )
  }

  function calcularPerdaFiltragemValores(
    volumeProduzido,
    volumeFiltrado
  ) {
    const produzido =
      Number(volumeProduzido)

    const filtrado =
      Number(volumeFiltrado)

    if (
      !Number.isFinite(produzido) ||
      produzido <= 0 ||
      !Number.isFinite(filtrado)
    ) {
      return null
    }

    /*
     * Fórmula:
     *
     * Perda =
     * Volume produzido no tanque
     * - Volume total filtrado
     *
     * % perda =
     * Volume perdido / Volume produzido × 100
     */
    const perda =
      produzido - filtrado

    const percentual =
      (perda / produzido) *
      100

    return {
      perda,
      percentual
    }
  }

  function calcularConcentracao() {
    const volumePre = Number(
      formFervura.volume_pre_fervura
    )

    const volumePos = Number(
      formFervura.volume_pos_fervura
    )

    const sgPre = Number(
      formFervura.densidade_pre_fervura
    )

    const sgPos = Number(
      formFervura.densidade_pos_fervura
    )

    if (
      !volumePre ||
      !volumePos ||
      !sgPre ||
      !sgPos
    ) {
      return null
    }

    const extratoPre =
      (sgPre - 1000) / 1000

    const extratoPos =
      (sgPos - 1000) / 1000

    const esperado =
      volumePre * extratoPre

    const obtido =
      volumePos * extratoPos

    if (!esperado) {
      return null
    }

    return (
      (obtido / esperado) *
      100
    )
  }

  /*
   * =====================================================
   * RELACIONAMENTO DOS CICLOS DO TANQUE
   * =====================================================
   *
   * A lógica abaixo separa automaticamente as bateladas
   * de um mesmo tanque em ciclos de produção.
   *
   * Exemplo:
   *
   * F6 recebe:
   * - Batelada 1
   * - Batelada 2
   *
   * Ao registrar o tanque, as duas pertencem ao mesmo
   * ciclo.
   *
   * Depois que esse F6 é registrado e filtrado, entra
   * uma nova batelada no F6.
   *
   * O novo registro de tanque passa a considerar somente
   * as bateladas criadas DEPOIS do último registro de
   * tanque daquele F6.
   *
   * Assim o histórico antigo não aparece novamente.
   */

  function ultimoRegistroTanque(tanqueId) {
    if (!tanqueId) {
      return null
    }

    const registros =
      registrosTanque
        .filter(
          registro =>
            Number(registro.tanque_id) ===
            Number(tanqueId)
        )
        .sort((a, b) => {
          const dataA = new Date(
            a.created_at || 0
          ).getTime()

          const dataB = new Date(
            b.created_at || 0
          ).getTime()

          return dataB - dataA
        })

    return registros[0] || null
  }

  function bateladasDoTanque(tanqueId) {
    if (!tanqueId) {
      return []
    }

    const bateladasDoTanqueSelecionado =
      bateladas.filter(
        batelada =>
          Number(batelada.tanque_id) ===
          Number(tanqueId)
      )

    if (
      bateladasDoTanqueSelecionado.length ===
      0
    ) {
      return []
    }

    /*
     * Último registro de tanque representa o fechamento
     * do ciclo anterior.
     */
    const ultimoRegistro =
      ultimoRegistroTanque(tanqueId)

    if (
      !ultimoRegistro ||
      !ultimoRegistro.created_at
    ) {
      return bateladasDoTanqueSelecionado
    }

    const dataFechamento =
      new Date(
        ultimoRegistro.created_at
      ).getTime()

    /*
     * Somente bateladas criadas depois do último
     * registro de tanque pertencem ao novo ciclo.
     */
    const bateladasCicloAtual =
      bateladasDoTanqueSelecionado.filter(
        batelada => {
          if (!batelada.created_at) {
            return false
          }

          const dataBatelada =
            new Date(
              batelada.created_at
            ).getTime()

          return (
            dataBatelada >
            dataFechamento
          )
        }
      )

    return bateladasCicloAtual.sort(
      (a, b) => {
        const dataA =
          new Date(
            a.created_at || 0
          ).getTime()

        const dataB =
          new Date(
            b.created_at || 0
          ).getTime()

        return dataA - dataB
      }
    )
  }

  function registrosDoTanque(tanqueId) {
    return registrosTanque.filter(
      registro =>
        Number(registro.tanque_id) ===
        Number(tanqueId)
    )
  }

  function filtragensDoTanque(tanqueId) {
    return filtragensRegistradas.filter(
      filtragem =>
        Number(
          filtragem.tanque_origem_id
        ) === Number(tanqueId)
    )
  }

  function proximoNumeroFiltragem(
    tanqueId
  ) {
    const registros =
      filtragensDoTanque(tanqueId)

    if (registros.length === 0) {
      return 1
    }

    return (
      Math.max(
        ...registros.map(
          registro =>
            Number(
              registro.numero_filtragem
            ) || 0
        )
      ) + 1
    )
  }

  async function selecionarTanqueParaFiltragem(
    tanqueId
  ) {
    setTanqueFiltragemId(tanqueId)
    limparMensagem()

    if (!tanqueId) {
      setFiltragens([
        novaFiltragem(1)
      ])
      return
    }

    const numero =
      proximoNumeroFiltragem(
        tanqueId
      )

    const registros =
      filtragensDoTanque(tanqueId)

    const ultimo =
      registros.length > 0
        ? [...registros].sort(
            (a, b) =>
              Number(
                b.numero_filtragem
              ) -
              Number(
                a.numero_filtragem
              )
          )[0]
        : null

    setFiltragens([
      novaFiltragem(
        numero,
        ultimo?.volume_tanque_final ??
          ''
      )
    ])
  }

  function adicionarFiltragem() {
    setFiltragens(atuais => {
      const ultima =
        atuais[atuais.length - 1]

      const proximoNumero =
        (Number(
          ultima?.numero_filtragem
        ) || 0) + 1

      return [
        ...atuais,
        novaFiltragem(
          proximoNumero,
          ultima?.volume_tanque_final ||
            ''
        )
      ]
    })
  }

  function removerFiltragem(numero) {
    setFiltragens(atuais => {
      if (atuais.length <= 1) {
        return atuais
      }

      return atuais.filter(
        filtragem =>
          filtragem.numero_filtragem !==
          numero
      )
    })
  }

  /*
   * =====================================================
   * VALIDAÇÕES
   * =====================================================
   */

  function validarFervura() {
    const campos = [
      [
        'Data',
        formFervura.data_batelada
      ],
      [
        'Código',
        formFervura.codigo
      ],
      [
        'Produto',
        formFervura.produto_id
      ],
      [
        'Volume pré-fervura',
        formFervura.volume_pre_fervura
      ],
      [
        'Densidade pré-fervura',
        formFervura.densidade_pre_fervura
      ],
      [
        'Volume pós-fervura',
        formFervura.volume_pos_fervura
      ],
      [
        'Densidade pós-fervura',
        formFervura.densidade_pos_fervura
      ]
    ]

    const vazio = campos.find(
      ([, valor]) =>
        valor === '' ||
        valor === null ||
        valor === undefined
    )

    if (vazio) {
      throw new Error(
        `Preencha o campo "${vazio[0]}".`
      )
    }

    const volumePre = Number(
      formFervura.volume_pre_fervura
    )

    const volumePos = Number(
      formFervura.volume_pos_fervura
    )

    const sgPre = Number(
      formFervura.densidade_pre_fervura
    )

    const sgPos = Number(
      formFervura.densidade_pos_fervura
    )

    if (
      volumePre <= 0 ||
      volumePos <= 0
    ) {
      throw new Error(
        'Os volumes precisam ser maiores que zero.'
      )
    }

    if (volumePos > volumePre) {
      throw new Error(
        'O volume pós-fervura não pode ser maior que o volume pré-fervura.'
      )
    }

    if (
      sgPre < 1000 ||
      sgPre > 1200 ||
      sgPos < 1000 ||
      sgPos > 1200
    ) {
      throw new Error(
        'As densidades devem estar entre 1000 e 1200 SG.'
      )
    }
  }

  async function salvarFervura(e) {
    e.preventDefault()

    if (salvando) {
      return
    }

    setSalvando(true)
    limparMensagem()

    try {
      const user = sessao?.user

      if (!user) {
        throw new Error(
          'Usuário não autenticado.'
        )
      }

      validarFervura()

      const produtoSelecionado =
        produtos.find(
          produto =>
            Number(produto.id) ===
            Number(
              formFervura.produto_id
            )
        )

      const tanqueSelecionado =
        tanques.find(
          tanque =>
            Number(tanque.id) ===
            Number(
              formFervura.tanque_id
            )
        )

      if (!produtoSelecionado) {
        throw new Error(
          'Produto selecionado não encontrado.'
        )
      }

      const {
        data: batelada,
        error: erroBatelada
      } = await supabase
        .from('bateladas')
        .insert({
          data_batelada:
            formFervura.data_batelada,

          codigo:
            formFervura.codigo.trim(),

          produto:
            produtoSelecionado.nome,

          produto_id:
            Number(
              formFervura.produto_id
            ),

          tanque_destino:
            tanqueSelecionado?.nome ||
            null,

          tanque_id:
            formFervura.tanque_id
              ? Number(
                  formFervura.tanque_id
                )
              : null,

          usuario_id: user.id,

          observacao:
            formFervura.observacao.trim() ||
            null
        })
        .select()
        .single()

      if (erroBatelada) {
        throw erroBatelada
      }

      const {
        error: erroFervura
      } = await supabase
        .from('fervuras')
        .insert({
          batelada_id: batelada.id,

          usuario_id: user.id,

          volume_pre_fervura:
            Number(
              formFervura.volume_pre_fervura
            ),

          densidade_pre_fervura:
            Number(
              formFervura.densidade_pre_fervura
            ),

          volume_pos_fervura:
            Number(
              formFervura.volume_pos_fervura
            ),

          densidade_pos_fervura:
            Number(
              formFervura.densidade_pos_fervura
            ),

          observacao:
            formFervura.observacao.trim() ||
            null
        })

      if (erroFervura) {
        throw erroFervura
      }

      mostrarMensagem(
        'Fervura registrada com sucesso!'
      )

      setFormFervura({
        ...FORM_FERVURA_INICIAL,
        data_batelada: DATA_ATUAL()
      })

      await carregarDados()
    } catch (erro) {
      console.error(erro)

      mostrarMensagem(
        'Erro: ' +
          (erro.message ||
            'Não foi possível salvar a fervura.'),
        'erro'
      )
    } finally {
      setSalvando(false)
    }
  }

  function validarTanque() {
    if (!formTanque.tanque_id) {
      throw new Error(
        'Selecione o tanque.'
      )
    }

    const volume = Number(
      formTanque.volume_final
    )

    const densidade = Number(
      formTanque.densidade_final
    )

    if (!volume || volume <= 0) {
      throw new Error(
        'Informe um volume final válido.'
      )
    }

    if (
      !densidade ||
      densidade < 1000 ||
      densidade > 1200
    ) {
      throw new Error(
        'Informe uma densidade final entre 1000 e 1200 SG.'
      )
    }

    if (!formTanque.foto_nivel) {
      throw new Error(
        'Tire ou selecione a foto do nível do tanque.'
      )
    }

    if (!formTanque.foto_refratometro) {
      throw new Error(
        'Tire ou selecione a foto do refratômetro.'
      )
    }
  }

  async function enviarFoto(
    arquivo,
    userId
  ) {
    if (!arquivo) {
      return null
    }

    const extensao =
      arquivo.name.includes('.')
        ? arquivo.name
            .split('.')
            .pop()
            .toLowerCase()
        : 'jpg'

    const nomeArquivo =
      `${userId}/` +
      `${Date.now()}-` +
      `${Math.random()
        .toString(36)
        .substring(2)}.` +
      extensao

    const {
      error: erroUpload
    } = await supabase.storage
      .from('fotos_producao')
      .upload(
        nomeArquivo,
        arquivo,
        {
          cacheControl: '3600',
          upsert: false
        }
      )

    if (erroUpload) {
      throw erroUpload
    }

    const {
      data: urlData
    } = supabase.storage
      .from('fotos_producao')
      .getPublicUrl(
        nomeArquivo
      )

    return urlData.publicUrl
  }

  async function salvarTanque(e) {
    e.preventDefault()

    if (salvando) {
      return
    }

    setSalvando(true)
    limparMensagem()

    try {
      const user = sessao?.user

      if (!user) {
        throw new Error(
          'Usuário não autenticado.'
        )
      }

      validarTanque()

      /*
       * IMPORTANTE:
       * Usa somente as bateladas do ciclo atual.
       *
       * Se o F6 já teve um registro de tanque,
       * as bateladas anteriores ficam fora.
       */
      const bateladasVinculadas =
        bateladasDoTanque(
          formTanque.tanque_id
        )

      if (
        bateladasVinculadas.length ===
        0
      ) {
        throw new Error(
          'Esse tanque ainda não possui nenhuma batelada nova vinculada a este ciclo.'
        )
      }

      const tanqueSelecionado =
        tanques.find(
          tanque =>
            Number(tanque.id) ===
            Number(
              formTanque.tanque_id
            )
        )

      if (!tanqueSelecionado) {
        throw new Error(
          'Tanque selecionado não encontrado.'
        )
      }

      const fotoNivelUrl =
        await enviarFoto(
          formTanque.foto_nivel,
          user.id
        )

      const fotoRefratometroUrl =
        await enviarFoto(
          formTanque.foto_refratometro,
          user.id
        )

      const {
        error
      } = await supabase
        .from('tanques')
        .insert({
          tanque_id:
            Number(
              formTanque.tanque_id
            ),

          tanque:
            tanqueSelecionado.nome,

          volume_final:
            Number(
              formTanque.volume_final
            ),

          densidade_final:
            Number(
              formTanque.densidade_final
            ),

          foto_nivel_url:
            fotoNivelUrl,

          foto_refratometro_url:
            fotoRefratometroUrl,

          observacao:
            formTanque.observacao.trim() ||
            null,

          usuario_id:
            user.id
        })

      if (error) {
        throw error
      }

      mostrarMensagem(
        'Tanque registrado com sucesso!'
      )

      setFormTanque({
        ...FORM_TANQUE_INICIAL
      })

      await carregarDados()
    } catch (erro) {
      console.error(erro)

      mostrarMensagem(
        'Erro: ' +
          (erro.message ||
            'Não foi possível salvar o tanque.'),
        'erro'
      )
    } finally {
      setSalvando(false)
    }
  }

  function validarFiltragem(
    filtragem
  ) {
    const tanqueSelecionado =
      tanques.find(
        tanque =>
          Number(tanque.id) ===
          Number(
            tanqueFiltragemId
          )
      )

    const semMedidor =
      tanqueSelecionado?.nome === 'F3' ||
      tanqueSelecionado?.nome === 'F4'

    if (
      !semMedidor &&
      (!filtragem.volume_tanque_inicial ||
        !filtragem.volume_tanque_final)
    ) {
      throw new Error(
        `Preencha os volumes do tanque na ${filtragem.numero_filtragem}ª filtragem.`
      )
    }

    if (
      !filtragem.posicao_f5_inicial ||
      !filtragem.posicao_f5_final
    ) {
      throw new Error(
        `Informe as posições inicial e final do F5 na ${filtragem.numero_filtragem}ª filtragem.`
      )
    }

    if (
      filtragem.posicao_f5_inicial ===
        'medidor' &&
      (!filtragem.volume_f5_inicial ||
        Number(
          filtragem.volume_f5_inicial
        ) < 0)
    ) {
      throw new Error(
        `Informe o volume inicial do F5 na ${filtragem.numero_filtragem}ª filtragem.`
      )
    }

    if (
      filtragem.posicao_f5_final ===
        'medidor' &&
      (!filtragem.volume_f5_final ||
        Number(
          filtragem.volume_f5_final
        ) < 0)
    ) {
      throw new Error(
        `Informe o volume final do F5 na ${filtragem.numero_filtragem}ª filtragem.`
      )
    }
  }

  async function salvarFiltragens(e) {
    e.preventDefault()

    if (salvando) {
      return
    }

    setSalvando(true)
    limparMensagem()

    try {
      const user = sessao?.user

      if (!user) {
        throw new Error(
          'Usuário não autenticado.'
        )
      }

      if (!tanqueFiltragemId) {
        throw new Error(
          'Selecione o tanque filtrado.'
        )
      }

      const registros =
        registrosDoTanque(
          tanqueFiltragemId
        )

      if (registros.length === 0) {
        throw new Error(
          'Não existe registro de produção para esse tanque.'
        )
      }

      /*
       * O registro mais recente representa o tanque
       * correspondente ao ciclo que está sendo filtrado.
       */
      const registroTanque =
        [...registros].sort(
          (a, b) => {
            const dataA =
              new Date(
                a.created_at || 0
              ).getTime()

            const dataB =
              new Date(
                b.created_at || 0
              ).getTime()

            return dataB - dataA
          }
        )[0]

      const numeroInicial =
        proximoNumeroFiltragem(
          tanqueFiltragemId
        )

      const dados = []

      for (
        let indice = 0;
        indice < filtragens.length;
        indice++
      ) {
        const filtragem =
          filtragens[indice]

        validarFiltragem(
          filtragem
        )

        const numero =
          numeroInicial + indice

        const registrosAnteriores =
          filtragensDoTanque(
            tanqueFiltragemId
          )

        const ultimaRegistrada =
          registrosAnteriores.length > 0
            ? [...registrosAnteriores]
                .sort(
                  (a, b) =>
                    Number(
                      b.numero_filtragem
                    ) -
                    Number(
                      a.numero_filtragem
                    )
                )[0]
            : null

        let volumeInicial =
          filtragem.volume_tanque_inicial

        if (
          indice === 0 &&
          ultimaRegistrada?.volume_tanque_final !==
            null &&
          ultimaRegistrada?.volume_tanque_final !==
            undefined
        ) {
          volumeInicial =
            ultimaRegistrada.volume_tanque_final
        }

        if (
          indice > 0 &&
          filtragens[indice - 1]
            ?.volume_tanque_final
        ) {
          volumeInicial =
            filtragens[indice - 1]
              .volume_tanque_final
        }

        dados.push({
          tanque_registro_id:
            registroTanque.id,

          tanque_origem_id:
            Number(
              tanqueFiltragemId
            ),

          tanque:
            registroTanque.tanque,

          numero_filtragem:
            numero,

          volume_tanque_inicial:
            volumeInicial !== '' &&
            volumeInicial !== null &&
            volumeInicial !== undefined
              ? Number(
                  volumeInicial
                )
              : null,

          volume_tanque_final:
            filtragem.volume_tanque_final !==
              '' &&
            filtragem.volume_tanque_final !==
              null
              ? Number(
                  filtragem.volume_tanque_final
                )
              : null,

          volume_f5_inicial:
            filtragem.volume_f5_inicial !==
              ''
              ? Number(
                  filtragem.volume_f5_inicial
                )
              : null,

          volume_f5_final:
            filtragem.volume_f5_final !==
              ''
              ? Number(
                  filtragem.volume_f5_final
                )
              : null,

          posicao_f5_inicial:
            filtragem.posicao_f5_inicial ||
            null,

          posicao_f5_final:
            filtragem.posicao_f5_final ||
            null,

          teve_envase:
            Boolean(
              filtragem.teve_envase
            ),

          observacao:
            filtragem.observacao.trim() ||
            null,

          usuario_id:
            user.id
        })
      }

      const {
        error
      } = await supabase
        .from('filtragens')
        .insert(dados)

      if (error) {
        throw error
      }

      const ultimoNumero =
        numeroInicial +
        filtragens.length -
        1

      mostrarMensagem(
        filtragens.length === 1
          ? `Filtragem ${ultimoNumero} registrada com sucesso!`
          : `${filtragens.length} filtragens registradas com sucesso!`
      )

      const ultima =
        filtragens[
          filtragens.length - 1
        ]

      setFiltragens([
        novaFiltragem(
          ultimoNumero + 1,
          ultima?.volume_tanque_final ||
            ''
        )
      ])

      await carregarDados()
    } catch (erro) {
      console.error(erro)

      mostrarMensagem(
        'Erro: ' +
          (erro.message ||
            'Não foi possível salvar a filtragem.'),
        'erro'
      )
    } finally {
      setSalvando(false)
    }
  }

  /*
   * =====================================================
   * LOGIN
   * =====================================================
   */

  async function fazerLogin(e) {
    e.preventDefault()

    if (entrando) {
      return
    }

    setEntrando(true)
    setErroLogin('')

    try {
      const {
        error
      } =
        await supabase.auth.signInWithPassword(
          {
            email: email.trim(),
            password: senha
          }
        )

      if (error) {
        throw error
      }
    } catch (erro) {
      console.error(erro)

      setErroLogin(
        'E-mail ou senha incorretos.'
      )
    } finally {
      setEntrando(false)
    }
  }

  async function sair() {
    await supabase.auth.signOut()
    setSessao(null)
    setTela('inicio')
    limparDados()
  }

  function voltarInicio() {
    setTela('inicio')
    limparMensagem()
  }

  function abrirTela(nome) {
    limparMensagem()
    setTela(nome)
  }

  function formatarNumero(
    numero,
    casas = 0
  ) {
    if (
      numero === null ||
      numero === undefined ||
      numero === ''
    ) {
      return '-'
    }

    return Number(numero).toLocaleString(
      'pt-BR',
      {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas
      }
    )
  }

  function formatarData(data) {
    if (!data) {
      return '-'
    }

    const partes =
      String(data).split('-')

    if (partes.length !== 3) {
      return data
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`
  }

  function mensagemComponente() {
    if (!mensagem) {
      return null
    }

    return (
      <div
        className={
          tipoMensagem === 'erro'
            ? 'mensagem erro'
            : 'mensagem'
        }
      >
        {mensagem}
      </div>
    )
  }

  /*
   * =====================================================
   * INDICADORES DE HOJE
   * =====================================================
   */

  const indicadoresHoje = useMemo(() => {
    const hoje = DATA_ATUAL()

    const bateladasHoje =
      bateladas.filter(
        batelada =>
          batelada.data_batelada ===
          hoje
      )

    const fervurasHoje =
      fervuras.filter(fervura => {
        const batelada =
          bateladas.find(
            item =>
              item.id ===
              fervura.batelada_id
          )

        return (
          batelada?.data_batelada ===
          hoje
        )
      })

    const producaoHoje =
      registrosTanque.filter(
        registro => {
          if (!registro.created_at) {
            return false
          }

          return (
            String(
              registro.created_at
            ).slice(0, 10) === hoje
          )
        }
      )

    const litrosHoje =
      producaoHoje.reduce(
        (total, registro) =>
          total +
          (Number(
            registro.volume_final
          ) || 0),
        0
      )

    return {
      bateladas:
        bateladasHoje.length,

      fervuras:
        fervurasHoje.length,

      litros:
        litrosHoje
    }
  }, [
    bateladas,
    fervuras,
    registrosTanque
  ])

  /*
   * =====================================================
   * ÚLTIMOS REGISTROS
   * =====================================================
   */

  const ultimosRegistros =
    useMemo(() => {
      const registros = []

      bateladas
        .slice(0, 5)
        .forEach(
          batelada => {
            registros.push({
              tipo: 'Fervura',
              icone: '🔥',
              titulo:
                batelada.codigo ||
                'Batelada',
              detalhe:
                batelada.produto ||
                '-',
              data:
                batelada.data_batelada,
              ordem:
                batelada.created_at ||
                batelada.data_batelada
            })
          }
        )

      registrosTanque
        .slice(0, 5)
        .forEach(
          registro => {
            registros.push({
              tipo: 'Tanque',
              icone: '🛢️',
              titulo:
                registro.tanque ||
                'Tanque',
              detalhe:
                `${formatarNumero(
                  registro.volume_final,
                  0
                )} L`,
              data:
                registro.created_at
                  ? String(
                      registro.created_at
                    ).slice(0, 10)
                  : '',
              ordem:
                registro.created_at ||
                ''
            })
          }
        )

      filtragensRegistradas
        .slice(0, 5)
        .forEach(
          registro => {
            registros.push({
              tipo: 'Filtragem',
              icone: '🧪',
              titulo:
                `${registro.tanque || 'Tanque'} — ${registro.numero_filtragem}ª`,
              detalhe:
                registro.volume_tanque_final !==
                null
                  ? `${formatarNumero(
                      registro.volume_tanque_final,
                      0
                    )} L`
                  : 'Volume não informado',
              data:
                registro.created_at
                  ? String(
                      registro.created_at
                    ).slice(0, 10)
                  : '',
              ordem:
                registro.created_at ||
                ''
            })
          }
        )

      return registros
        .sort(
          (a, b) =>
            new Date(
              b.ordem || 0
            ) -
            new Date(
              a.ordem || 0
            )
        )
        .slice(0, 5)
    }, [
      bateladas,
      registrosTanque,
      filtragensRegistradas
    ])

  /*
   * =====================================================
   * CARREGAMENTO
   * =====================================================
   */

  if (carregando) {
    return (
      <div className="login">
        <div className="login-box">
          <h1>WALNUT</h1>
          <p>Carregando...</p>
        </div>
      </div>
    )
  }

  /*
   * =====================================================
   * LOGIN
   * =====================================================
   */

  if (!sessao) {
    return (
      <div className="login">
        <div className="login-box">
          <h1>WALNUT</h1>

          <p>
            Controle de Produção
          </p>

          <form
            onSubmit={fazerLogin}
          >
            <label>
              E-mail

              <input
                type="email"
                value={email}
                onChange={e =>
                  setEmail(
                    e.target.value
                  )
                }
                autoComplete="email"
                required
              />
            </label>

            <label>
              Senha

              <input
                type="password"
                value={senha}
                onChange={e =>
                  setSenha(
                    e.target.value
                  )
                }
                autoComplete="current-password"
                required
              />
            </label>

            {erroLogin && (
              <div className="mensagem erro">
                {erroLogin}
              </div>
            )}

            <button
              className="botao-salvar"
              type="submit"
              disabled={entrando}
            >
              {entrando
                ? 'Entrando...'
                : 'ENTRAR'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  /*
   * =====================================================
   * COMPONENTES
   * =====================================================
   */

  function Cabecalho() {
    return (
      <header className="header">
        <div>
          <h1>WALNUT</h1>

          <span>
            Controle de Produção
          </span>
        </div>

        <button
          className="sair"
          onClick={sair}
          type="button"
        >
          Sair
        </button>
      </header>
    )
  }

  function Menu() {
    return (
      <nav className="menu">
        <button
          type="button"
          className={
            tela === 'inicio'
              ? 'ativo'
              : ''
          }
          onClick={() =>
            abrirTela('inicio')
          }
        >
          🏠
          <span>Início</span>
        </button>

        <button
          type="button"
          className={
            tela === 'dados'
              ? 'ativo'
              : ''
          }
          onClick={() =>
            abrirTela('dados')
          }
        >
          📋
          <span>Dados</span>
        </button>

        <button
          type="button"
          className={
            tela === 'indicadores'
              ? 'ativo'
              : ''
          }
          onClick={() =>
            abrirTela(
              'indicadores'
            )
          }
        >
          📊
          <span>Indicadores</span>
        </button>
      </nav>
    )
  }

  /*
   * =====================================================
   * TELA FERVURA
   * =====================================================
   */

    if (tela === 'fervura') {
    const evaporacao =
      calcularEvaporacao()

    const eficiencia =
      calcularEficienciaMostura()

    return (
      <div className="app">
        <Cabecalho />

        <main className="conteudo tela-formulario">

          <button
            className="voltar"
            type="button"
            onClick={voltarInicio}
          >
            ← Voltar
          </button>

          <div className="titulo-formulario">
            <div className="titulo-icone">
              🔥
            </div>

            <div>
              <h2>Registro de Fervura</h2>
              <p>
                Registre os dados da batelada e
                acompanhe os resultados.
              </p>
            </div>
          </div>

          <form onSubmit={salvarFervura}>

            {/* =====================================================
                DADOS DA BATELADA
            ===================================================== */}

            <div className="bloco-formulario">
              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  01
                </span>

                <div>
                  <h3>Dados da batelada</h3>
                  <p>Identificação da produção</p>
                </div>
              </div>

              <div className="campo-duplo">

                <label>
                  Data

                  <input
                    type="date"
                    value={
                      formFervura.data_batelada
                    }
                    onChange={e =>
                      alterarFervura(
                        'data_batelada',
                        e.target.value
                      )
                    }
                    required
                  />
                </label>

                <label>
                  Código da batelada

                  <input
                    type="text"
                    placeholder="Ex.: 270826-1"
                    value={
                      formFervura.codigo
                    }
                    onChange={e =>
                      alterarFervura(
                        'codigo',
                        e.target.value
                      )
                    }
                    required
                  />
                </label>

              </div>

              <label>
                Produto

                <select
                  value={
                    formFervura.produto_id
                  }
                  onChange={e =>
                    alterarFervura(
                      'produto_id',
                      e.target.value
                    )
                  }
                  required
                >
                  <option value="">
                    Selecione o produto...
                  </option>

                  {produtos.map(
                    produto => (
                      <option
                        key={produto.id}
                        value={produto.id}
                      >
                        {produto.nome}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Tanque destino

                <select
                  value={
                    formFervura.tanque_id
                  }
                  onChange={e =>
                    alterarFervura(
                      'tanque_id',
                      e.target.value
                    )
                  }
                >
                  <option value="">
                    Selecione o tanque...
                  </option>

                  {tanques.map(
                    tanque => (
                      <option
                        key={tanque.id}
                        value={tanque.id}
                      >
                        {tanque.nome} —{' '}
                        {tanque.capacidade_litros} L
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>

            {/* =====================================================
                PRÉ-FERVURA
            ===================================================== */}

            <div className="bloco-formulario destaque-pre">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  02
                </span>

                <div>
                  <h3>Antes da fervura</h3>
                  <p>Dados de entrada da fervura</p>
                </div>
              </div>

              <div className="campo-duplo">

                <label>
                  Volume

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="Ex.: 2.000"
                      value={
                        formFervura
                          .volume_pre_fervura
                      }
                      onChange={e =>
                        alterarFervura(
                          'volume_pre_fervura',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>L</span>
                  </div>
                </label>

                <label>
                  Densidade

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="1"
                      min="1000"
                      max="1200"
                      inputMode="numeric"
                      placeholder="Ex.: 1040"
                      value={
                        formFervura
                          .densidade_pre_fervura
                      }
                      onChange={e =>
                        alterarFervura(
                          'densidade_pre_fervura',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>SG</span>
                  </div>

                  {formFervura
                    .densidade_pre_fervura && (
                    <small className="conversao">
                      ≈{' '}
                      {formatarNumero(
                        sgParaPlato(
                          formFervura
                            .densidade_pre_fervura
                        ),
                        2
                      )}{' '}
                      °P
                    </small>
                  )}
                </label>

              </div>
            </div>

            {/* =====================================================
                PÓS-FERVURA
            ===================================================== */}

            <div className="bloco-formulario destaque-pos">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  03
                </span>

                <div>
                  <h3>Depois da fervura</h3>
                  <p>Resultado após a fervura</p>
                </div>
              </div>

              <div className="campo-duplo">

                <label>
                  Volume

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="Ex.: 1.700"
                      value={
                        formFervura
                          .volume_pos_fervura
                      }
                      onChange={e =>
                        alterarFervura(
                          'volume_pos_fervura',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>L</span>
                  </div>
                </label>

                <label>
                  Densidade

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="1"
                      min="1000"
                      max="1200"
                      inputMode="numeric"
                      placeholder="Ex.: 1048"
                      value={
                        formFervura
                          .densidade_pos_fervura
                      }
                      onChange={e =>
                        alterarFervura(
                          'densidade_pos_fervura',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>SG</span>
                  </div>

                  {formFervura
                    .densidade_pos_fervura && (
                    <small className="conversao">
                      ≈{' '}
                      {formatarNumero(
                        sgParaPlato(
                          formFervura
                            .densidade_pos_fervura
                        ),
                        2
                      )}{' '}
                      °P
                    </small>
                  )}
                </label>

              </div>
            </div>

            {/* =====================================================
                RESULTADOS
            ===================================================== */}

            {(evaporacao !== null ||
              eficiencia !== null) && (

              <div className="painel-resultados">

                <div className="painel-resultados-titulo">
                  <span>📊</span>

                  <div>
                    <strong>Resultados</strong>
                    <small>
                      Indicadores calculados automaticamente
                    </small>
                  </div>
                </div>

                <div className="resultado-grid">

                  {evaporacao !== null && (
                    <div className="resultado-item">
                      <span>
                        Evaporação
                      </span>

                      <strong>
                        {evaporacao.toFixed(2)}%
                      </strong>
                    </div>
                  )}

                  {eficiencia !== null && (
                    <div className="resultado-item">
                      <span>
                        Eficiência da mostura
                      </span>

                      <strong>
                        {eficiencia.toFixed(2)}%
                      </strong>
                    </div>
                  )}

                </div>
              </div>
            )}

            {/* =====================================================
                OBSERVAÇÃO
            ===================================================== */}

            <div className="bloco-formulario">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  04
                </span>

                <div>
                  <h3>Observação</h3>
                  <p>Informações adicionais</p>
                </div>
              </div>

              <label>
                Observação

                <textarea
                  placeholder="Digite alguma observação sobre esta batelada..."
                  value={
                    formFervura.observacao
                  }
                  onChange={e =>
                    alterarFervura(
                      'observacao',
                      e.target.value
                    )
                  }
                />
              </label>

            </div>

            {mensagemComponente()}

            <button
              className="botao-salvar"
              type="submit"
              disabled={salvando}
            >
              {salvando
                ? 'Salvando...'
                : '✓  SALVAR FERVURA'}
            </button>

          </form>

        </main>

        <Menu />
      </div>
    )
  }  

/*
 * =====================================================
 * TELA FILTRAGEM
 * =====================================================
 */

if (tela === 'filtragem') {
  const tanqueSelecionado =
    tanques.find(
      tanque =>
        Number(tanque.id) ===
        Number(tanqueFiltragemId)
    )

  const semMedidor =
    tanqueSelecionado?.nome === 'F3' ||
    tanqueSelecionado?.nome === 'F4'

  const volumeFiltrado =
    calcularVolumeFiltradoTanque(
      tanqueFiltragemId
    )

  return (
    <div className="app">
      <Cabecalho />

      <main className="conteudo">

        <button
          className="voltar"
          type="button"
          onClick={voltarInicio}
        >
          ← Voltar
        </button>

        <div className="titulo-tela">
          <span className="icone-tela">🧪</span>

          <div>
            <h2>Registro de Filtragem</h2>
            <p>
              Registre cada etapa da filtragem
              do tanque.
            </p>
          </div>
        </div>

        <form onSubmit={salvarFiltragens}>

          {/* TANQUE */}
          <section className="bloco-formulario destaque">

            <div className="bloco-titulo">
              <span>1</span>

              <div>
                <h3>Tanque filtrado</h3>
                <small>
                  Selecione o tanque que será filtrado.
                </small>
              </div>
            </div>

            <label>
              Tanque

              <select
                value={tanqueFiltragemId}
                onChange={e =>
                  selecionarTanqueParaFiltragem(
                    e.target.value
                  )
                }
                required
              >
                <option value="">
                  Selecione o tanque...
                </option>

                {tanques.map(tanque => (
                  <option
                    key={tanque.id}
                    value={tanque.id}
                  >
                    {tanque.nome} —{' '}
                    {tanque.capacidade_litros} L
                  </option>
                ))}
              </select>
            </label>

            {tanqueSelecionado && (
              <div className="info-tanque">

                <div className="info-tanque-topo">
                  <strong>
                    {tanqueSelecionado.nome}
                  </strong>

                  <span>
                    {tanqueSelecionado.capacidade_litros} L
                  </span>
                </div>

                {semMedidor ? (
                  <p>
                    ⚠️ Este tanque não possui medidor
                    de nível. Os volumes do tanque são
                    opcionais.
                  </p>
                ) : (
                  <p>
                    ✓ Volume do tanque acompanhado
                    pelo medidor.
                  </p>
                )}

                {volumeFiltrado > 0 && (
                  <div className="volume-acumulado">
                    <span>
                      Volume já filtrado
                    </span>

                    <strong>
                      {formatarNumero(
                        volumeFiltrado,
                        0
                      )}{' '}
                      L
                    </strong>
                  </div>
                )}

              </div>
            )}

          </section>

          {/* FILTRAGENS */}
          <div className="bloco-titulo secao-filtragem">
            <span>2</span>

            <div>
              <h3>Etapas da filtragem</h3>
              <small>
                Registre cada passagem pelo filtro.
              </small>
            </div>
          </div>

          {filtragens.map(filtragem => (
            <section
              className="card-filtragem"
              key={filtragem.numero_filtragem}
            >

              {/* CABEÇALHO */}
              <div className="cabecalho-filtragem">

                <div className="numero-filtragem">
                  <strong>
                    {filtragem.numero_filtragem}
                  </strong>

                  <div>
                    <span>
                      {filtragem.numero_filtragem}ª
                      filtragem
                    </span>

                    <small>
                      Dados desta etapa
                    </small>
                  </div>
                </div>

                {filtragens.length > 1 && (
                  <button
                    type="button"
                    className="botao-remover"
                    onClick={() =>
                      removerFiltragem(
                        filtragem.numero_filtragem
                      )
                    }
                  >
                    × Remover
                  </button>
                )}

              </div>

              {/* VOLUMES DO TANQUE */}
              <div className="subtitulo-form">
                <span>📏</span>
                <strong>Volume do tanque</strong>
              </div>

              <div className="campo-duplo">

                <label>
                  Volume inicial (L)

                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={
                      filtragem.volume_tanque_inicial
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'volume_tanque_inicial',
                        e.target.value
                      )
                    }
                    required={!semMedidor}
                  />

                  {semMedidor && (
                    <small>
                      Opcional — sem medidor.
                    </small>
                  )}
                </label>

                <label>
                  Volume final (L)

                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={
                      filtragem.volume_tanque_final
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'volume_tanque_final',
                        e.target.value
                      )
                    }
                    required={!semMedidor}
                  />

                  {semMedidor && (
                    <small>
                      Opcional — sem medidor.
                    </small>
                  )}
                </label>

              </div>

              {/* F5 */}
              <div className="subtitulo-form f5-titulo">
                <span>🧪</span>
                <div>
                  <strong>F5 — tanque filtrado</strong>
                  <small>
                    Informe a posição do nível e,
                    quando possível, o volume.
                  </small>
                </div>
              </div>

              <div className="campo-duplo">

                <label>
                  Posição inicial

                  <select
                    value={
                      filtragem.posicao_f5_inicial
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'posicao_f5_inicial',
                        e.target.value
                      )
                    }
                    required
                  >
                    <option value="">
                      Selecione...
                    </option>

                    <option value="abaixo">
                      Abaixo do medidor
                    </option>

                    <option value="medidor">
                      No medidor
                    </option>

                    <option value="acima">
                      Acima do medidor
                    </option>
                  </select>
                </label>

                <label>
                  Volume F5 inicial (L)

                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={
                      filtragem.volume_f5_inicial
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'volume_f5_inicial',
                        e.target.value
                      )
                    }
                    disabled={
                      filtragem.posicao_f5_inicial !==
                      'medidor'
                    }
                  />

                  {filtragem.posicao_f5_inicial !==
                    'medidor' && (
                    <small>
                      Volume não mensurável.
                    </small>
                  )}
                </label>

              </div>

              <div className="campo-duplo">

                <label>
                  Posição final

                  <select
                    value={
                      filtragem.posicao_f5_final
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'posicao_f5_final',
                        e.target.value
                      )
                    }
                    required
                  >
                    <option value="">
                      Selecione...
                    </option>

                    <option value="abaixo">
                      Abaixo do medidor
                    </option>

                    <option value="medidor">
                      No medidor
                    </option>

                    <option value="acima">
                      Acima do medidor
                    </option>
                  </select>
                </label>

                <label>
                  Volume F5 final (L)

                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={
                      filtragem.volume_f5_final
                    }
                    onChange={e =>
                      alterarFiltragem(
                        filtragem.numero_filtragem,
                        'volume_f5_final',
                        e.target.value
                      )
                    }
                    disabled={
                      filtragem.posicao_f5_final !==
                      'medidor'
                    }
                  />

                  {filtragem.posicao_f5_final !==
                    'medidor' && (
                    <small>
                      Volume não mensurável.
                    </small>
                  )}
                </label>

              </div>

              {/* ENVASE */}
              <label className="campo-envase">
                Teve envase?

                <select
                  value={
                    filtragem.teve_envase
                      ? 'sim'
                      : 'nao'
                  }
                  onChange={e =>
                    alterarFiltragem(
                      filtragem.numero_filtragem,
                      'teve_envase',
                      e.target.value === 'sim'
                    )
                  }
                >
                  <option value="nao">
                    Não
                  </option>

                  <option value="sim">
                    Sim
                  </option>
                </select>
              </label>

              {/* OBSERVAÇÃO */}
              <label>
                Observação

                <textarea
                  value={
                    filtragem.observacao
                  }
                  onChange={e =>
                    alterarFiltragem(
                      filtragem.numero_filtragem,
                      'observacao',
                      e.target.value
                    )
                  }
                  placeholder="Alguma informação importante sobre esta filtragem?"
                />
              </label>

            </section>
          ))}

          {/* ADICIONAR */}
          {tanqueSelecionado && (
            <button
              type="button"
              className="botao-adicionar-filtragem"
              onClick={adicionarFiltragem}
            >
              <span>＋</span>
              <div>
                <strong>
                  Adicionar outra filtragem
                </strong>

                <small>
                  Para continuar o ciclo deste tanque
                </small>
              </div>
            </button>
          )}

          {mensagemComponente()}

          {/* SALVAR */}
          <button
            className="botao-salvar botao-salvar-grande"
            type="submit"
            disabled={
              salvando ||
              !tanqueFiltragemId
            }
          >
            {salvando
              ? 'Salvando...'
              : filtragens.length > 1
              ? 'SALVAR FILTRAGENS'
              : 'SALVAR FILTRAGEM'}
          </button>

        </form>

      </main>

      <Menu />
    </div>
  )
}
  /*
   * =====================================================
   * TELA TANQUE
   * =====================================================
   */

    if (tela === 'tanque') {
    const tanqueSelecionado =
      tanques.find(
        tanque =>
          Number(tanque.id) ===
          Number(
            formTanque.tanque_id
          )
      )

    const bateladasVinculadas =
      bateladasDoTanque(
        formTanque.tanque_id
      )

    const ultimoRegistro =
      ultimoRegistroTanque(
        formTanque.tanque_id
      )

    return (
      <div className="app">
        <Cabecalho />

        <main className="conteudo tela-formulario">

          <button
            className="voltar"
            type="button"
            onClick={voltarInicio}
          >
            ← Voltar
          </button>

          <div className="titulo-formulario">
            <div className="titulo-icone">
              🛢️
            </div>

            <div>
              <h2>Registro de Tanque</h2>
              <p>
                Registre o volume, densidade e
                evidências da medição.
              </p>
            </div>
          </div>

          <form onSubmit={salvarTanque}>

            {/* =====================================================
                TANQUE
            ===================================================== */}

            <div className="bloco-formulario">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  01
                </span>

                <div>
                  <h3>Tanque</h3>
                  <p>Selecione o tanque da produção</p>
                </div>
              </div>

              <label>
                Tanque

                <select
                  value={
                    formTanque.tanque_id
                  }
                  onChange={e =>
                    alterarTanque(
                      'tanque_id',
                      e.target.value
                    )
                  }
                  required
                >
                  <option value="">
                    Selecione o tanque...
                  </option>

                  {tanques.map(
                    tanque => (
                      <option
                        key={tanque.id}
                        value={tanque.id}
                      >
                        {tanque.nome} —{' '}
                        {tanque.capacidade_litros} L
                      </option>
                    )
                  )}
                </select>
              </label>

              {tanqueSelecionado && (
                <div className="info-tanque">

                  <div className="info-tanque-titulo">
                    <strong>
                      {tanqueSelecionado.nome}
                    </strong>

                    <span>
                      {tanqueSelecionado.capacidade_litros} L
                    </span>
                  </div>

                  <div className="info-tanque-ciclo">
                    <strong>
                      Bateladas do ciclo atual
                    </strong>

                    {bateladasVinculadas.length ===
                    0 ? (
                      <p>
                        Nenhuma batelada nova
                        encontrada para este ciclo.
                      </p>
                    ) : (
                      <div className="lista-bateladas">
                        {bateladasVinculadas.map(
                          batelada => (
                            <div
                              key={
                                batelada.id
                              }
                              className="item-batelada"
                            >
                              <span>•</span>

                              <div>
                                <strong>
                                  {batelada.codigo ||
                                    'Sem código'}
                                </strong>

                                {batelada.produto && (
                                  <small>
                                    {batelada.produto}
                                  </small>
                                )}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {ultimoRegistro && (
                      <small className="ciclo-anterior">
                        Ciclo anterior encerrado em{' '}
                        {ultimoRegistro.created_at
                          ? new Date(
                              ultimoRegistro.created_at
                            ).toLocaleString(
                              'pt-BR'
                            )
                          : '-'}
                      </small>
                    )}
                  </div>

                </div>
              )}

            </div>

            {/* =====================================================
                MEDIÇÃO
            ===================================================== */}

            <div className="bloco-formulario destaque-pos">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  02
                </span>

                <div>
                  <h3>Medição final</h3>
                  <p>Dados medidos no tanque</p>
                </div>
              </div>

              <div className="campo-duplo">

                <label>
                  Volume final

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="Ex.: 2.000"
                      value={
                        formTanque.volume_final
                      }
                      onChange={e =>
                        alterarTanque(
                          'volume_final',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>L</span>
                  </div>
                </label>

                <label>
                  Densidade final

                  <div className="campo-com-unidade">
                    <input
                      type="number"
                      step="1"
                      min="1000"
                      max="1200"
                      inputMode="numeric"
                      placeholder="Ex.: 1044"
                      value={
                        formTanque
                          .densidade_final
                      }
                      onChange={e =>
                        alterarTanque(
                          'densidade_final',
                          e.target.value
                        )
                      }
                      required
                    />

                    <span>SG</span>
                  </div>

                  {formTanque
                    .densidade_final && (
                    <small className="conversao">
                      ≈{' '}
                      {formatarNumero(
                        sgParaPlato(
                          formTanque
                            .densidade_final
                        ),
                        2
                      )}{' '}
                      °P
                    </small>
                  )}
                </label>

              </div>

            </div>

            {/* =====================================================
                FOTOS
            ===================================================== */}

            <div className="bloco-formulario">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  03
                </span>

                <div>
                  <h3>Comprovação da medição</h3>
                  <p>
                    Tire as fotos diretamente pelo celular
                  </p>
                </div>
              </div>

              <div className="fotos-medicao">

                <label className="campo-foto">
                  <span className="foto-icone">
                    📏
                  </span>

                  <span className="foto-texto">
                    <strong>
                      Nível do tanque
                    </strong>

                    <small>
                      Foto da régua/nível do tanque
                    </small>
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={e =>
                      alterarTanque(
                        'foto_nivel',
                        e.target.files?.[0] ||
                          null
                      )
                    }
                    required
                  />
                </label>

                <label className="campo-foto">
                  <span className="foto-icone">
                    🔬
                  </span>

                  <span className="foto-texto">
                    <strong>
                      Refratômetro
                    </strong>

                    <small>
                      Foto mostrando a leitura
                    </small>
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={e =>
                      alterarTanque(
                        'foto_refratometro',
                        e.target.files?.[0] ||
                          null
                      )
                    }
                    required
                  />
                </label>

              </div>

            </div>

            {/* =====================================================
                OBSERVAÇÃO
            ===================================================== */}

            <div className="bloco-formulario">

              <div className="bloco-cabecalho">
                <span className="bloco-numero">
                  04
                </span>

                <div>
                  <h3>Observação</h3>
                  <p>Informações adicionais</p>
                </div>
              </div>

              <label>
                Observação

                <textarea
                  placeholder="Digite alguma observação sobre o tanque..."
                  value={
                    formTanque.observacao
                  }
                  onChange={e =>
                    alterarTanque(
                      'observacao',
                      e.target.value
                    )
                  }
                />
              </label>

            </div>

            {mensagemComponente()}

            <button
              className="botao-salvar"
              type="submit"
              disabled={
                salvando ||
                !formTanque.tanque_id
              }
            >
              {salvando
                ? 'Salvando...'
                : '✓  SALVAR TANQUE'}
            </button>

          </form>

        </main>

        <Menu />
      </div>
    )
  }
  /*
   * =====================================================
   * TELA DADOS
   * =====================================================
   */

  if (tela === 'dados') {
    return (
      <div className="app">
        <Cabecalho />

        <main className="conteudo">
          <h2>
            Dados da produção
          </h2>

          {carregandoDados ? (
            <div className="vazio">
              <div>⏳</div>

              <p>
                Atualizando dados...
              </p>
            </div>
          ) : (
            <>
              <section className="indicadores">
                <div className="card">
                  <span>
                    BATELADAS
                  </span>

                  <strong>
                    {
                      bateladas.length
                    }
                  </strong>
                </div>

                <div className="card">
                  <span>
                    REGISTROS DE
                    TANQUE
                  </span>

                  <strong>
                    {
                      registrosTanque.length
                    }
                  </strong>
                </div>

                <div className="card">
                  <span>
                    FILTRAGENS
                  </span>

                  <strong>
                    {
                      filtragensRegistradas.length
                    }
                  </strong>
                </div>
              </section>

              <h3>
                Últimas bateladas
              </h3>

              {bateladas.length ===
              0 ? (
                <div className="vazio">
                  <div>📋</div>

                  <p>
                    Nenhuma batelada
                    registrada.
                  </p>
                </div>
              ) : (
                <div className="lista-registros">
                  {bateladas
                    .slice(0, 10)
                    .map(
                      batelada => (
                        <div
                          className="resultado"
                          key={
                            batelada.id
                          }
                        >
                          <strong>
                            {
                              batelada.codigo
                            }
                          </strong>

                          <div>
                            {
                              batelada.produto
                            }
                          </div>

                          <small>
                            {formatarData(
                              batelada.data_batelada
                            )}

                            {batelada.tanque_destino
                              ? ` • ${batelada.tanque_destino}`
                              : ''}
                          </small>
                        </div>
                      )
                    )}
                </div>
              )}
            </>
          )}
        </main>

        <Menu />
      </div>
    )
  }

  /*
   * =====================================================
   * TELA INDICADORES
   * =====================================================
   */

  if (tela === 'indicadores') {
    const fervurasComDados =
      fervuras
        .map(fervura => {
          const batelada =
            bateladas.find(
              item =>
                item.id ===
                fervura.batelada_id
            )

          return {
            ...fervura,
            batelada
          }
        })
        .filter(
          item =>
            item.batelada
        )

    /*
     * =====================================================
     * EVAPORAÇÃO MÉDIA
     * =====================================================
     */

    const evaporacoesValidas =
      fervurasComDados
        .map(item =>
          calcularEvaporacaoValores(
            item.volume_pre_fervura,
            item.volume_pos_fervura
          )
        )
        .filter(
          valor =>
            valor !== null &&
            Number.isFinite(valor)
        )

    const evaporacaoMedia =
      evaporacoesValidas.length > 0
        ? evaporacoesValidas.reduce(
            (total, valor) =>
              total + valor,
            0
          ) /
          evaporacoesValidas.length
        : null

    /*
     * =====================================================
     * EFICIÊNCIA MÉDIA DA MOSTURA
     * =====================================================
     */

    const eficienciasValidas =
      fervurasComDados
        .map(item =>
          calcularEficienciaMosturaValores(
            item.volume_pre_fervura,
            item.densidade_pre_fervura
          )
        )
        .filter(
          valor =>
            valor !== null &&
            Number.isFinite(valor)
        )

    const eficienciaMedia =
      eficienciasValidas.length > 0
        ? eficienciasValidas.reduce(
            (total, valor) =>
              total + valor,
            0
          ) /
          eficienciasValidas.length
        : null

    /*
     * =====================================================
     * VOLUME TOTAL PRODUZIDO
     * =====================================================
     */

    const volumeTotalTanques =
      registrosTanque.reduce(
        (total, registro) =>
          total +
          (Number(
            registro.volume_final
          ) || 0),
        0
      )

    /*
     * =====================================================
     * VOLUME TOTAL FILTRADO
     * =====================================================
     *
     * Soma:
     *
     * volume final - volume inicial
     *
     * de cada filtragem.
     *
     * NÃO usa volume do F5.
     */

    const volumeTotalFiltrado =
      filtragensRegistradas.reduce(
        (total, registro) => {
          const inicial = Number(
            registro.volume_tanque_inicial
          )

          const final = Number(
            registro.volume_tanque_final
          )

          if (
            !Number.isFinite(
              inicial
            ) ||
            !Number.isFinite(
              final
            ) ||
            final < inicial
          ) {
            return total
          }

          return (
            total +
            (final - inicial)
          )
        },
        0
      )

    /*
     * =====================================================
     * PERDA TOTAL NA FILTRAGEM
     * =====================================================
     */

    const dadosPerdaFiltragem =
      calcularPerdaFiltragemValores(
        volumeTotalTanques,
        volumeTotalFiltrado
      )

    /*
     * =====================================================
     * INDICADORES POR TANQUE
     * =====================================================
     */

    const indicadoresPorTanque =
      tanques
        .map(tanque => {
          const registros =
            registrosDoTanque(
              tanque.id
            )

          const filtragensDoTanqueAtual =
            filtragensDoTanque(
              tanque.id
            )

          const produzido =
            registros.reduce(
              (total, registro) =>
                total +
                (Number(
                  registro.volume_final
                ) || 0),
              0
            )

          const filtrado =
            filtragensDoTanqueAtual.reduce(
              (
                total,
                filtragem
              ) => {
                const inicial =
                  Number(
                    filtragem.volume_tanque_inicial
                  )

                const final =
                  Number(
                    filtragem.volume_tanque_final
                  )

                if (
                  !Number.isFinite(
                    inicial
                  ) ||
                  !Number.isFinite(
                    final
                  ) ||
                  final < inicial
                ) {
                  return total
                }

                return (
                  total +
                  (final -
                    inicial)
                )
              },
              0
            )

          const perda =
            calcularPerdaFiltragemValores(
              produzido,
              filtrado
            )

          return {
            ...tanque,
            produzido,
            filtrado,
            perda:
              perda?.perda ??
              null,
            percentualPerda:
              perda?.percentual ??
              null
          }
        })
        .filter(
          item =>
            item.produzido > 0 ||
            item.filtrado > 0
        )

    return (
      <div className="app">
        <Cabecalho />

        <main className="conteudo">
          <h2>
            Indicadores
          </h2>

          <section className="indicadores">
            <div className="card">
              <span>
                BATELADAS HOJE
              </span>

              <strong>
                {
                  indicadoresHoje.bateladas
                }
              </strong>
            </div>

            <div className="card">
              <span>
                PRODUÇÃO HOJE
              </span>

              <strong>
                {formatarNumero(
                  indicadoresHoje.litros,
                  0
                )}{' '}
                L
              </strong>
            </div>

            <div className="card">
              <span>
                EFICIÊNCIA MÉDIA
              </span>

              <strong>
                {eficienciaMedia !==
                null
                  ? `${eficienciaMedia.toFixed(
                      2
                    )}%`
                  : '-'}
              </strong>

              <small>
                Mostura
              </small>
            </div>

            <div className="card">
              <span>
                EVAPORAÇÃO MÉDIA
              </span>

              <strong>
                {evaporacaoMedia !==
                null
                  ? `${evaporacaoMedia.toFixed(
                      2
                    )}%`
                  : '-'}
              </strong>
            </div>
          </section>

          <section className="indicadores">
            <div className="card">
              <span>
                VOLUME PRODUZIDO
              </span>

              <strong>
                {formatarNumero(
                  volumeTotalTanques,
                  0
                )}{' '}
                L
              </strong>
            </div>

            <div className="card">
              <span>
                VOLUME FILTRADO
              </span>

              <strong>
                {formatarNumero(
                  volumeTotalFiltrado,
                  0
                )}{' '}
                L
              </strong>
            </div>

            <div className="card">
              <span>
                PERDA NA FILTRAGEM
              </span>

              <strong>
                {dadosPerdaFiltragem
                  ? `${formatarNumero(
                      dadosPerdaFiltragem.perda,
                      0
                    )} L`
                  : '-'}
              </strong>
            </div>

            <div className="card">
              <span>
                % PERDA FILTRAGEM
              </span>

              <strong>
                {dadosPerdaFiltragem
                  ? `${dadosPerdaFiltragem.percentual.toFixed(
                      2
                    )}%`
                  : '-'}
              </strong>
            </div>
          </section>

          <h3>
            Perda por tanque
          </h3>

          {indicadoresPorTanque.length ===
          0 ? (
            <div className="vazio">
              <div>🧪</div>

              <p>
                Ainda não existem
                dados suficientes
                para calcular as
                perdas.
              </p>
            </div>
          ) : (
            <div className="lista-registros">
              {indicadoresPorTanque.map(
                item => (
                  <div
                    className="resultado"
                    key={item.id}
                  >
                    <div
                      style={{
                        display:
                          'flex',
                        justifyContent:
                          'space-between',
                        alignItems:
                          'center',
                        gap: '12px'
                      }}
                    >
                      <strong>
                        {item.nome}
                      </strong>

                      <strong>
                        {item.percentualPerda !==
                        null
                          ? `${item.percentualPerda.toFixed(
                              2
                            )}% perda`
                          : '-'}
                      </strong>
                    </div>

                    <div>
                      Produzido:{' '}
                      {formatarNumero(
                        item.produzido,
                        0
                      )}{' '}
                      L
                    </div>

                    <div>
                      Filtrado:{' '}
                      {formatarNumero(
                        item.filtrado,
                        0
                      )}{' '}
                      L
                    </div>

                    <div>
                      Perdido:{' '}
                      {item.perda !==
                      null
                        ? `${formatarNumero(
                            item.perda,
                            0
                          )} L`
                        : '-'}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          <h3>
            Fervuras recentes
          </h3>

          {fervurasComDados.length ===
          0 ? (
            <div className="vazio">
              <div>📊</div>

              <p>
                Ainda não existem
                dados suficientes.
              </p>

              <span>
                Registre as
                fervuras para
                começar a
                acompanhar os
                indicadores.
              </span>
            </div>
          ) : (
            <div className="lista-registros">
              {fervurasComDados
                .slice(0, 10)
                .map(item => {
                  const evaporacao =
                    calcularEvaporacaoValores(
                      item.volume_pre_fervura,
                      item.volume_pos_fervura
                    )

                  const eficiencia =
                    calcularEficienciaMosturaValores(
                      item.volume_pre_fervura,
                      item.densidade_pre_fervura
                    )

                  const platoPre =
                    sgParaPlato(
                      item.densidade_pre_fervura
                    )

                  return (
                    <div
                      className="resultado"
                      key={item.id}
                    >
                      <strong>
                        {
                          item.batelada
                            .codigo
                        }
                      </strong>

                      <div>
                        Pré-fervura:{' '}
                        {formatarNumero(
                          item.volume_pre_fervura,
                          0
                        )}{' '}
                        L
                      </div>

                      <div>
                        °P
                        pré-fervura:{' '}
                        {platoPre !==
                        null
                          ? formatarNumero(
                              platoPre,
                              2
                            )
                          : '-'}
                        °P
                      </div>

                      <div>
                        Pós-fervura:{' '}
                        {formatarNumero(
                          item.volume_pos_fervura,
                          0
                        )}{' '}
                        L
                      </div>

                      {evaporacao !==
                        null && (
                        <div>
                          Evaporação:{' '}
                          <strong>
                            {evaporacao.toFixed(
                              2
                            )}
                            %
                          </strong>
                        </div>
                      )}

                      {eficiencia !==
                        null && (
                        <div>
                          Eficiência da
                          mostura:{' '}
                          <strong>
                            {eficiencia.toFixed(
                              2
                            )}
                            %
                          </strong>
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
          )}
        </main>

        <Menu />
      </div>
    )
  }

  /*
   * =====================================================
   * TELA INICIAL
   * =====================================================
   */

  return (
    <div className="app">
      <Cabecalho />

      <main className="conteudo">

        {instalacaoPWA && (
          <button
            type="button"
            onClick={async () => {
              await instalacaoPWA.prompt()
              setInstalacaoPWA(null)
            }}
          >
            📱 Instalar App Walnut
          </button>
        )}

        <section className="boas-vindas">
        
          <h2>
            Olá! 👋
          </h2>

          <p>
            Registre os dados da
            produção.
          </p>

          {carregandoDados && (
            <small>
              Atualizando dados...
            </small>
          )}
        </section>

        <section className="indicadores">
          <div className="card">
            <span>
              BATELADAS HOJE
            </span>

            <strong>
              {
                indicadoresHoje.bateladas
              }
            </strong>
          </div>

          <div className="card">
            <span>
              PRODUÇÃO HOJE
            </span>

            <strong>
              {formatarNumero(
                indicadoresHoje.litros,
                0
              )}{' '}
              L
            </strong>
          </div>
        </section>

        <h3>
          Novo registro
        </h3>

        <section className="acoes">
          <button
            type="button"
            onClick={() =>
              abrirTela('fervura')
            }
          >
            <div>🔥</div>

            <strong>
              Fervura
            </strong>

            <span>
              Volume, SG,
              evaporação e
              eficiência
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormTanque(
                FORM_TANQUE_INICIAL
              )

              abrirTela('tanque')
            }}
          >
            <div>🛢️</div>

            <strong>
              Tanque
            </strong>

            <span>
              Volume e SG final
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTanqueFiltragemId(
                ''
              )

              setFiltragens([
                novaFiltragem(1)
              ])

              abrirTela('filtragem')
            }}
          >
            <div>🧪</div>

            <strong>
              Filtragem
            </strong>

            <span>
              Controle das
              filtragens
            </span>
          </button>
        </section>

        <h3>
          Últimos registros
        </h3>

        {ultimosRegistros.length ===
        0 ? (
          <div className="vazio">
            <div>📋</div>

            <p>
              Nenhum registro
              ainda.
            </p>

            <span>
              Os registros da
              produção aparecerão
              aqui.
            </span>
          </div>
        ) : (
          <div className="lista-registros">
            {ultimosRegistros.map(
              (
                registro,
                index
              ) => (
                <div
                  className="resultado"
                  key={`${registro.tipo}-${registro.ordem}-${index}`}
                >
                  <div
                    style={{
                      display:
                        'flex',
                      alignItems:
                        'center',
                      gap: '10px'
                    }}
                  >
                    <span
                      style={{
                        fontSize:
                          '1.5rem'
                      }}
                    >
                      {
                        registro.icone
                      }
                    </span>

                    <div>
                      <strong>
                        {
                          registro.titulo
                        }
                      </strong>

                      <div>
                        {
                          registro.detalhe
                        }
                      </div>

                      <small>
                        {formatarData(
                          registro.data
                        )}
                      </small>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {mensagemComponente()}
      </main>

      <Menu />
    </div>
  )
}

export default App