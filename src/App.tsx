import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard, Bot, Search, Users, Kanban, Flame, CalendarCheck,
  BarChart3, BookOpen, Settings, Plus, ArrowUpRight, CheckCircle2,
  XCircle, Clock, Phone, MessageSquare, Mail, Globe, MapPin, Star,
  Sparkles, Send, Copy, Check, ChevronRight, Filter, AlertTriangle,
  Building2, DollarSign, TrendingUp, Target, ShieldCheck, ExternalLink,
  RefreshCw, Trash2, Edit3, Play, FileText, Briefcase, Zap, Menu, X,
  HelpCircle, Award, Sliders, ListChecks, Eye
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, FunnelChart, Funnel, LabelList
} from 'recharts';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

// ============================================================================
// CONFIGURAÇÃO DO BANCO DE DADOS (FIREBASE / FIRESTORE)
// ============================================================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'prospect-ai-saas-v1';

// ============================================================================
// CONSTANTES E CONFIGURAÇÕES DO FUNIL COMERCIAL
// ============================================================================
const FUNNEL_STAGES = [
  { id: 'novo_lead', label: '1. Novo Lead', color: 'bg-slate-100 text-slate-700 border-slate-300' },
  { id: 'lead_analisado', label: '2. Lead Analisado', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'contato_realizado', label: '3. Contato Realizado', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'nao_atendeu', label: '4. Não Atendeu', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'aguardando_retorno', label: '5. Aguardando Retorno', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  { id: 'conversa_iniciada', label: '6. Conversa Iniciada', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { id: 'reuniao_agendada', label: '7. Reunião Agendada', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'reuniao_realizada', label: '8. Reunião Realizada', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  { id: 'proposta_enviada', label: '9. Proposta Enviada', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'negociacao', label: '10. Negociação', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { id: 'venda_fechada', label: '11. Venda Fechada', color: 'bg-emerald-50 text-emerald-700 border-emerald-300' },
  { id: 'venda_perdida', label: '12. Venda Perdida', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const NICHES = [
  'Clínicas de estética', 'Clínicas odontológicas', 'Consultórios médicos',
  'Salões de beleza', 'Barbearias', 'Restaurantes', 'Lojas de roupas',
  'Imobiliárias', 'Academias', 'Oficinas mecânicas', 'Empresas de construção',
  'Escritórios de advocacia', 'Empresas de eventos', 'Confeitarias',
  'Lojas de móveis', 'Empresas de serviços'
];

const DEFAULT_KNOWLEDGE_BASE = {
  companyName: 'WebPrime Studio Digital',
  description: 'Agência especializada no desenvolvimento de sites institucionais de alta conversão, landing pages e catálogos digitais para empresas locais e prestadores de serviços.',
  services: 'Criação de Sites Institucionais, Landing Pages de Alta Conversão, Catálogos Digitais com Agendamento via WhatsApp, Otimização SEO Local e Google Meu Negócio.',
  websiteTypes: 'Sites responsivos ultra-rápidos, páginas de captura para tráfego pago, vitrines digitais interativas e portais corporativos.',
  differentials: 'Entrega em até 10 dias úteis, design exclusivo focado em conversão mobile, integração direta com WhatsApp e suporte técnico dedicado.',
  portfolio: 'Mais de 120 projetos entregues para clínicas médicas, escritórios de advocacia, imobiliárias e negócios locais.',
  startingPrice: 'R$ 1.800,00',
  investmentRange: 'R$ 1.800,00 a R$ 4.500,00',
  paymentMethods: 'PIX com 10% de desconto, Entrada de 50% + 50% na entrega, ou até 6x sem juros no cartão.',
  deliveryTime: '7 a 12 dias úteis após envio do briefing.',
  commercialConditions: 'Domínio e hospedagem grátis no primeiro ano, certificado SSL incluso e treinamento para gestão básica.',
  commonObjections: '1) "Já tenho Instagram e funciona bem" -> Instagram é rede de descoberta, mas não passa autoridade no Google nem organiza serviços.\n2) "Está caro" -> O site se paga com apenas 1 ou 2 novos clientes captados pelo Google.\n3) "Não tenho tempo para cuidar" -> Entregamos tudo pronto e configurado.',
  salesArguments: 'Empresas sem site perdem diariamente buscas qualificadas no Google para concorrentes menos preparados. Um site profissional eleva a percepção de valor e facilita o agendamento.',
  faq: 'O site aparece no Google? Sim, entregamos com estrutura SEO otimizada. Funciona no celular? 100% responsivo.'
};

// ============================================================================
// SERVIÇO DE INTELIGÊNCIA ARTIFICIAL (GEMINI API + GOOGLE SEARCH GROUNDING)
// ============================================================================
const DEFAULT_GEMINI_API_KEY = "";
const GEMINI_MODEL = "gemini-flash-latest";

async function callGeminiAPI({
  prompt,
  systemInstruction,
  useSearch = false,
  responseSchema = null,
  customApiKey = "",
}: {
  prompt: string;
  systemInstruction?: string;
  useSearch?: boolean;
  responseSchema?: any;
  customApiKey?: string;
}) {
  const apiKey = (customApiKey || DEFAULT_GEMINI_API_KEY).trim();
  if (!apiKey) {
    throw new Error("HTTP 401 - Chave de API n?o configurada.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-goog-api-key": apiKey,
  };

  const payload: any = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  if (useSearch) {
    payload.tools = [{ google_search: {} }];
  }

  if (responseSchema) {
    payload.generationConfig = {
      responseMimeType: "application/json",
      responseSchema,
    };
  }

  let lastError: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}${errBody ? ` - ${errBody}` : ""}`);
      }

      const data = await res.json();
      const candidate = data?.candidates?.[0];
      const parts = candidate?.content?.parts || [];
      const text = parts
        .map((p: any) => p?.text || "")
        .filter(Boolean)
        .join("\n")
        .trim();

      const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
      const grounding = groundingChunks
        .map((chunk: any) => {
          if (chunk?.web?.uri) {
            return {
              web: {
                uri: chunk.web.uri,
                title: chunk.web.title || chunk.web.uri,
              },
            };
          }
          return null;
        })
        .filter(Boolean);

      return { text, grounding };
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || "");
      if (msg.includes("HTTP 401") || msg.includes("HTTP 403") || msg.includes("HTTP 400")) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }

  throw lastError || new Error("Falha ao consultar a API do Gemini.");
}

function extractJsonArray(rawText) {
  if (!rawText) return [];
  const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
  const objStart = cleaned.indexOf('{');
  const objEnd = cleaned.lastIndexOf('}');
  if (objStart !== -1 && objEnd !== -1 && objEnd > objStart) {
    const parsedObj = JSON.parse(cleaned.slice(objStart, objEnd + 1));
    if (Array.isArray(parsedObj.empresas)) return parsedObj.empresas;
    if (Array.isArray(parsedObj.leads)) return parsedObj.leads;
    if (Array.isArray(parsedObj.results)) return parsedObj.results;
    return [parsedObj];
  }
  throw new Error('A IA não retornou uma lista estruturada de empresas.');
}

// ============================================================================
// COMPONENTE PRINCIPAL DA APLICAÇÃO SAAS
// ============================================================================
export default function App() {
  // Autenticação e Persistência
  const [user, setUser] = useState(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dbError, setDbError] = useState(null);

  // Navegação e UI
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Dados Principais do Sistema
  const [leads, setLeads] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [knowledgeBase, setKnowledgeBase] = useState(DEFAULT_KNOWLEDGE_BASE);
  const [customGeminiKey, setCustomGeminiKey] = useState(() => localStorage.getItem('prospectai_gemini_key') || DEFAULT_GEMINI_API_KEY);
  const [apiAuthRequired, setApiAuthRequired] = useState(false);
  const [scoreCriteria, setScoreCriteria] = useState({
    noWebsiteWeight: 40,
    weakWebsiteWeight: 30,
    googleRatingWeight: 20,
    contactAvailableWeight: 20,
    activeSocialWeight: 20
  });

  // Modais e Seleções
  const [selectedLead, setSelectedLead] = useState(null);
  const [leadModalTab, setLeadModalTab] = useState('relatorio');
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);

  // Estado do Módulo: Encontrar Oportunidades
  const [searchFilters, setSearchFilters] = useState({
    niche: 'Clínicas de estética',
    city: 'Belo Horizonte',
    state: 'MG',
    neighborhood: '',
    quantity: 6,
    opportunityType: 'Sem site próprio ou apenas Instagram',
    minScore: 70,
    naturalQuery: ''
  });
  const [isSearchingLeads, setIsSearchingLeads] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchProgress, setSearchProgress] = useState('');
  const [searchErrorMsg, setSearchErrorMsg] = useState('');
  // Estado do Módulo: Central de IA (Chat)
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Olá! Sou o **Cérebro Comercial da ProspectAI**. Estou conectado à sua Base de Conhecimento, ao seu CRM e à busca em tempo real.\n\nPosso ajudar você a:\n• Encontrar empresas reais sem site ou com presença digital fraca\n• Analisar seus leads do CRM e priorizar contatos de hoje\n• Criar roteiros de ligação baseados em **SPIN Selling**\n• Gerar abordagens personalizadas para WhatsApp, Instagram e E-mail\n\nComo posso impulsionar suas vendas hoje?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const chatEndRef = useRef(null);

  // Estado do Gerador de Mensagens / Roteiros
  const [msgGenConfig, setMsgGenConfig] = useState({
    leadId: '',
    channel: 'Primeira abordagem pelo WhatsApp',
    tone: 'Consultivo',
    generatedText: '',
    isGenerating: false
  });

  // Exibir notificações elegantes (sem alert())
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ==========================================================================
  // INICIALIZAÇÃO DE AUTENTICAÇÃO E SINCRONIZAÇÃO COM FIRESTORE
  // ==========================================================================
  useEffect(() => {
    if (!auth) {
      setIsLoadingData(false);
      return;
    }
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Erro na autenticação:', err);
        setDbError('Não foi possível autenticar na nuvem. Operando em sessão local.');
        setIsLoadingData(false);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setIsLoadingData(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !db) return;

    // 1. Escutar Leads do Usuário
    const leadsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'leads');
    const unsubLeads = onSnapshot(
      leadsRef,
      (snapshot) => {
        const loadedLeads = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        loadedLeads.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setLeads(loadedLeads);
        setIsLoadingData(false);
      },
      (err) => {
        console.error('Erro ao carregar leads:', err);
        setIsLoadingData(false);
      }
    );

    // 2. Escutar Tarefas / Agenda
    const tasksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'tasks');
    const unsubTasks = onSnapshot(
      tasksRef,
      (snapshot) => {
        const loadedTasks = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setTasks(loadedTasks);
      },
      (err) => console.error('Erro ao carregar tarefas:', err)
    );

    // 3. Escutar Base de Conhecimento Comercial
    const kbDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'knowledgeBase');
    const unsubKb = onSnapshot(
      kbDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setKnowledgeBase(prev => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.error('Erro ao carregar base de conhecimento:', err)
    );

    return () => {
      unsubLeads();
      unsubTasks();
      unsubKb();
    };
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiThinking]);

  // ==========================================================================
  // OPERAÇÕES DE BANCO DE DADOS (CRUD)
  // ==========================================================================
  const saveLeadToCRM = async (leadData) => {
    // Verificar duplicidade por nome e cidade
    const exists = leads.some(
      l => l.name.toLowerCase().trim() === leadData.name.toLowerCase().trim() &&
           (l.city || '').toLowerCase().trim() === (leadData.city || '').toLowerCase().trim()
    );
    if (exists) {
      showToast('Esta empresa já está cadastrada no seu CRM!', 'warning');
      return;
    }

    const newLead = {
      name: leadData.name || 'Empresa Sem Nome',
      niche: leadData.niche || 'Geral',
      address: leadData.address || '',
      city: leadData.city || '',
      state: leadData.state || '',
      phone: leadData.phone || '',
      whatsapp: leadData.whatsapp || leadData.phone || '',
      email: leadData.email || '',
      instagram: leadData.instagram || '',
      website: leadData.website || '',
      mapsUrl: leadData.mapsUrl || '',
      googleRating: leadData.googleRating || 0,
      reviewsCount: leadData.reviewsCount || 0,
      hasWebsite: Boolean(leadData.hasWebsite),
      websiteStatus: leadData.websiteStatus || (leadData.website ? 'Possui site' : 'Sem site próprio'),
      isResponsive: leadData.isResponsive ?? false,
      digitalProblems: leadData.digitalProblems || [],
      opportunities: leadData.opportunities || [],
      weaknesses: leadData.weaknesses || [],
      leadScore: Number(leadData.leadScore) || 75,
      scoreReasons: leadData.scoreReasons || [],
      confidenceLevel: leadData.confidenceLevel || 'Média-Alta (Dados públicos verificados)',
      recommendedArgument: leadData.recommendedArgument || '',
      bestApproach: leadData.bestApproach || '',
      possibleObjections: leadData.possibleObjections || '',
      suggestedSolution: leadData.suggestedSolution || '',
      aiRecommendation: leadData.aiRecommendation || '',
      stage: leadData.stage || 'novo_lead',
      priority: leadData.priority || (leadData.leadScore >= 80 ? 'ALTA' : leadData.leadScore >= 60 ? 'MÉDIA' : 'BAIXA'),
      dealValue: Number(leadData.dealValue) || 2200,
      contactPerson: leadData.contactPerson || '',
      source: leadData.source || 'Busca Inteligente IA',
      notes: leadData.notes || '',
      lossReason: '',
      flags: {
        answered: false,
        showedInterest: false,
        hasPotential: leadData.leadScore >= 70,
        wantsProposal: false,
        meetingScheduled: false,
        meetingHappened: false,
        closedWon: false
      },
      history: [
        {
          id: Date.now().toString(),
          date: new Date().toLocaleDateString('pt-BR'),
          action: 'Lead captado e analisado pela IA',
          result: `Score ${leadData.leadScore || 75}/100 - ${leadData.websiteStatus || 'Oportunidade identificada'}`
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      if (user && db) {
        const leadsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'leads');
        await addDoc(leadsRef, newLead);
      } else {
        setLeads(prev => [{ id: Date.now().toString(), ...newLead }, ...prev]);
      }
      showToast(`"${newLead.name}" adicionado ao CRM com sucesso!`);
    } catch (err) {
      console.error('Erro ao salvar lead:', err);
      showToast('Erro ao salvar lead no banco de dados.', 'error');
    }
  };

  const updateLead = async (leadId, updates) => {
    const updatedFields = { ...updates, updatedAt: new Date().toISOString() };
    try {
      if (user && db) {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'leads', leadId);
        await updateDoc(docRef, updatedFields);
      } else {
        setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, ...updatedFields } : l)));
      }
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead(prev => ({ ...prev, ...updatedFields }));
      }
    } catch (err) {
      console.error('Erro ao atualizar lead:', err);
      showToast('Erro ao atualizar dados do lead.', 'error');
    }
  };

  const deleteLead = async (leadId) => {
    try {
      if (user && db) {
        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'leads', leadId));
      } else {
        setLeads(prev => prev.filter(l => l.id !== leadId));
      }
      if (selectedLead?.id === leadId) setSelectedLead(null);
      showToast('Lead removido do CRM.');
    } catch (err) {
      console.error('Erro ao remover lead:', err);
    }
  };

  const addTask = async (taskData) => {
    const newTask = {
      title: taskData.title,
      leadName: taskData.leadName || '',
      leadId: taskData.leadId || '',
      dueDate: taskData.dueDate || new Date().toISOString().split('T')[0],
      type: taskData.type || 'Follow-up',
      completed: false,
      createdAt: new Date().toISOString()
    };
    try {
      if (user && db) {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'), newTask);
      } else {
        setTasks(prev => [{ id: Date.now().toString(), ...newTask }, ...prev]);
      }
      showToast('Tarefa agendada com sucesso!');
    } catch (err) {
      console.error('Erro ao criar tarefa:', err);
    }
  };

  const toggleTask = async (task) => {
    try {
      if (user && db) {
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', task.id), {
          completed: !task.completed
        });
      } else {
        setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, completed: !t.completed } : t)));
      }
    } catch (err) {
      console.error('Erro ao atualizar tarefa:', err);
    }
  };

  const saveKnowledgeBase = async () => {
    try {
      if (user && db) {
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'knowledgeBase'), knowledgeBase);
      }
      showToast('Base de Conhecimento Comercial atualizada! A IA já está usando os novos dados.');
    } catch (err) {
      console.error('Erro ao salvar base:', err);
      showToast('Erro ao salvar configurações.', 'error');
    }
  };

  // ==========================================================================
  // MÉTRICAS E DADOS ANALÍTICOS DO DASHBOARD (100% REAIS DO BANCO)
  // ==========================================================================
  const metrics = useMemo(() => {
    const total = leads.length;
    const novos = leads.filter(l => l.stage === 'novo_lead').length;
    const qualificados = leads.filter(l => l.leadScore >= 75 || l.stage === 'lead_analisado').length;
    const contatados = leads.filter(l => !['novo_lead', 'lead_analisado'].includes(l.stage)).length;
    const responderam = leads.filter(l => ['conversa_iniciada', 'reuniao_agendada', 'reuniao_realizada', 'proposta_enviada', 'negociacao', 'venda_fechada'].includes(l.stage)).length;
    const reunioes = leads.filter(l => ['reuniao_agendada', 'reuniao_realizada'].includes(l.stage)).length;
    const propostas = leads.filter(l => ['proposta_enviada', 'negociacao'].includes(l.stage)).length;
    const fechadas = leads.filter(l => l.stage === 'venda_fechada').length;
    const perdidas = leads.filter(l => l.stage === 'venda_perdida').length;

    const conversionRate = total > 0 ? ((fechadas / total) * 100).toFixed(1) : '0.0';
    const totalSoldValue = leads
      .filter(l => l.stage === 'venda_fechada')
      .reduce((acc, curr) => acc + (Number(curr.dealValue) || 0), 0);
    const pipelineValue = leads
      .filter(l => !['venda_fechada', 'venda_perdida'].includes(l.stage))
      .reduce((acc, curr) => acc + (Number(curr.dealValue) || 0), 0);

    // Agrupamento por Nicho
    const byNicheMap = {};
    leads.forEach(l => {
      const n = l.niche || 'Outros';
      if (!byNicheMap[n]) byNicheMap[n] = { name: n, leads: 0, vendas: 0, valor: 0 };
      byNicheMap[n].leads += 1;
      if (l.stage === 'venda_fechada') {
        byNicheMap[n].vendas += 1;
        byNicheMap[n].valor += Number(l.dealValue) || 0;
      }
    });
    const nicheData = Object.values(byNicheMap).slice(0, 6);

    // Funil resumido para gráfico
    const funnelChartData = [
      { stage: 'Encontrados', count: total, fill: '#1e3a8a' },
      { stage: 'Contatados', count: contatados, fill: '#2563eb' },
      { stage: 'Responderam', count: responderam, fill: '#0284c7' },
      { stage: 'Reuniões', count: reunioes + propostas + fechadas, fill: '#7c3aed' },
      { stage: 'Propostas', count: propostas + fechadas, fill: '#d97706' },
      { stage: 'Fechadas', count: fechadas, fill: '#059669' },
    ];

    // Próximas Ações Inteligentes
    const needFollowUp = leads.filter(l => ['nao_atendeu', 'aguardando_retorno', 'contato_realizado'].includes(l.stage));
    const scheduledMeetings = leads.filter(l => l.stage === 'reuniao_agendada');
    const openProposals = leads.filter(l => ['proposta_enviada', 'negociacao'].includes(l.stage));

    return {
      total, novos, qualificados, contatados, responderam, reunioes,
      propostas, fechadas, perdidas, conversionRate, totalSoldValue,
      pipelineValue, nicheData, funnelChartData, needFollowUp,
      scheduledMeetings, openProposals
    };
  }, [leads]);

  // ==========================================================================
  // BUSCA INTELIGENTE DE EMPRESAS REAIS VIA GOOGLE SEARCH GROUNDING
  // ==========================================================================
  const handleIntelligentLeadSearch = async (customPrompt = null) => {
    setIsSearchingLeads(true);
    setSearchResults([]);
    setSearchErrorMsg('');
    setSearchProgress('Conectando ao Google Search e diretórios comerciais públicos...');

    const queryDescription = customPrompt || searchFilters.naturalQuery ||
      `Encontre ${searchFilters.quantity} empresas reais do segmento "${searchFilters.niche}" em ${searchFilters.city} - ${searchFilters.state}${searchFilters.neighborhood ? `, bairro ${searchFilters.neighborhood}` : ''}. Foco em: ${searchFilters.opportunityType}.`;

    const systemPrompt = `Você é um Analista Sênior de Inteligência Comercial B2B e SDR especializado em prospecção para uma agência de desenvolvimento de sites.
Sua missão é pesquisar na web empresas REAIS e ATIVAS conforme a solicitação do usuário.
REGRAS RÍGIDAS DE CONFIABILIDADE:
1. Utilize APENAS empresas reais encontradas na busca. NUNCA invente nomes de empresas, telefones ou endereços.
2. Analise a presença digital real de cada empresa encontrada: verifique se possuem site próprio (domínio próprio) ou se usam apenas Instagram, Linktree, Doctoralia, iFood ou Google Meu Negócio.
3. Calcule um Lead Score de 0 a 100 baseado nos critérios:
   - Não possui site próprio (+40 pts) ou site desatualizado/não responsivo (+30 pts)
   - Boa reputação / avaliações no Google (+20 pts)
   - Canais de contato disponíveis como telefone/WhatsApp/Instagram (+20 pts)
   - Alto potencial de retorno financeiro com um site profissional (+20 pts)
4. Seja honesto sobre o grau de confiança das informações. Não afirme que a empresa tem orçamento aprovado; apresente hipóteses comerciais baseadas em evidências públicas.`;

    const prompt = `${queryDescription}

Pesquise empresas reais dessa região e nicho. Para cada empresa encontrada (tente encontrar até ${searchFilters.quantity} empresas reais), retorne EXCLUSIVAMENTE um array JSON válido (sem texto antes ou depois) contendo objetos com as seguintes chaves exatas:
- "name": string (nome real da empresa)
- "niche": string (segmento)
- "address": string (endereço real encontrado)
- "city": string (cidade)
- "state": string (UF)
- "phone": string (telefone comercial se encontrado, ou "")
- "whatsapp": string (whatsapp se encontrado, ou "")
- "email": string (e-mail se encontrado, ou "")
- "instagram": string (@instagram se encontrado, ou "")
- "website": string (URL do site próprio se existir, ou "")
- "mapsUrl": string (link se encontrado, ou "")
- "googleRating": number (nota de 0 a 5, ou 0 se não disponível)
- "reviewsCount": number (quantidade de avaliações, ou 0)
- "hasWebsite": boolean (true se possui domínio próprio ativo, false caso contrário)
- "websiteStatus": string (ex: "Sem site próprio (apenas Instagram)", "Site desatualizado", etc.)
- "isResponsive": boolean
- "digitalProblems": array de strings
- "opportunities": array de strings
- "weaknesses": array de strings
- "leadScore": number (de 0 a 100)
- "scoreReasons": array de strings explicando a nota
- "confidenceLevel": string (ex: "Alta - Dados públicos confirmados")
- "recommendedArgument": string
- "bestApproach": string
- "possibleObjections": string
- "suggestedSolution": string
- "aiRecommendation": string (diagnóstico comercial completo para vender um site da empresa "${knowledgeBase.companyName}", serviços: ${knowledgeBase.services}, investimento médio: ${knowledgeBase.investmentRange})
- "dealValue": number (valor estimado do projeto em reais, ex: 2200)`;

    try {
      setTimeout(() => setSearchProgress('Auditando presença digital, sites e avaliações públicas...'), 2000);
      setTimeout(() => setSearchProgress('Calculando Lead Score e gerando diagnósticos comerciais...'), 4500);

      const response = await callGeminiAPI({
        prompt,
        systemInstruction: systemPrompt,
        useSearch: true,
        customApiKey: customGeminiKey
      });

      let parsed = [];
      try {
        parsed = extractJsonArray(response.text);
      } catch (parseErr) {
        // Fallback: se a IA respondeu em texto livre, converte para JSON estruturado em uma segunda chamada
        setSearchProgress('Estruturando dados encontrados em relatórios individuais...');
        const formatRes = await callGeminiAPI({
          prompt: `Extraia todas as empresas mencionadas no texto abaixo e converta EXCLUSIVAMENTE para um array JSON válido seguindo as chaves: name, niche, address, city, state, phone, whatsapp, email, instagram, website, mapsUrl, googleRating, reviewsCount, hasWebsite, websiteStatus, isResponsive, digitalProblems, opportunities, weaknesses, leadScore, scoreReasons, confidenceLevel, recommendedArgument, bestApproach, possibleObjections, suggestedSolution, aiRecommendation, dealValue.\n\nTEXTO:\n${response.text}`,
          systemInstruction: 'Retorne APENAS o array JSON válido, sem markdown ou comentários.',
          useSearch: false,
          customApiKey: customGeminiKey
        });
        parsed = extractJsonArray(formatRes.text);
      }

      const filtered = parsed.filter(item => (item.leadScore || 0) >= (searchFilters.minScore || 0));
      const finalResults = filtered.length > 0 ? filtered : parsed;
      setSearchResults(finalResults);
      setApiAuthRequired(false);
      if (finalResults.length === 0) {
        setSearchErrorMsg('Nenhuma empresa retornada para esses filtros. Tente ampliar a região ou reduzir o Lead Score mínimo.');
      } else {
        showToast(`${finalResults.length} oportunidades reais analisadas pela IA!`);
      }
    } catch (err) {
      console.error('Erro na busca de leads:', err);
      const errMsg = String(err.message || err);
      setSearchErrorMsg(errMsg);
      const isAuthErr = errMsg.includes('401') || errMsg.includes('403') || errMsg.includes('API_KEY');
      if (isAuthErr) {
        setApiAuthRequired(true);
        showToast('Erro de autenticação na chave de API. Verifique a chave configurada.', 'error');
      } else {
        showToast('Falha na pesquisa: ' + errMsg.slice(0, 90), 'error');
      }
    } finally {
      setIsSearchingLeads(false);
      setSearchProgress('');
    }
  };

  // ==========================================================================
  // CENTRAL DE INTELIGÊNCIA ARTIFICIAL (CONVERSA INTEGRADA AO CRM)
  // ==========================================================================
  const handleSendChatMessage = async (presetText = null) => {
    const textToSend = presetText || chatInput;
    if (!textToSend.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsAiThinking(true);

    // Resumo real do CRM atual para dar contexto completo à IA
    const crmSummary = leads.map(l => ({
      id: l.id,
      nome: l.name,
      nicho: l.niche,
      cidade: l.city,
      etapa: FUNNEL_STAGES.find(s => s.id === l.stage)?.label || l.stage,
      score: l.leadScore,
      temSite: l.hasWebsite,
      site: l.website || 'Nenhum',
      instagram: l.instagram || 'Não informado',
      telefone: l.phone || 'Não informado',
      valor: l.dealValue,
      ultimaAtualizacao: l.updatedAt,
      historico: l.history?.slice(-2) || []
    }));

    const systemInstruction = `Você é o Cérebro Comercial da plataforma ProspectAI Pro, atuando como Diretor Comercial, SDR Sênior, Especialista em SPIN Selling, BANT, AIDA e Consultor de Conversão.

CONTEXTO DO NEGÓCIO DO USUÁRIO (BASE DE CONHECIMENTO):
- Empresa: ${knowledgeBase.companyName}
- Descrição: ${knowledgeBase.description}
- Serviços: ${knowledgeBase.services}
- Tipos de Sites: ${knowledgeBase.websiteTypes}
- Diferenciais: ${knowledgeBase.differentials}
- Faixa de Investimento: ${knowledgeBase.investmentRange} (A partir de ${knowledgeBase.startingPrice})
- Formas de Pagamento: ${knowledgeBase.paymentMethods}
- Prazo de Entrega: ${knowledgeBase.deliveryTime}
- Objeções Frequentes: ${knowledgeBase.commonObjections}

DADOS REAIS DO CRM DO USUÁRIO (${leads.length} leads cadastrados):
${JSON.stringify(crmSummary, null, 2)}

REGRAS DE CONDUTA:
1. Utilize APENAS os dados reais do CRM acima quando responder sobre leads cadastrados, prioridades, negociações paradas ou métricas. NUNCA invente leads ou históricos.
2. Se o usuário pedir para encontrar novas empresas na web, utilize sua ferramenta de pesquisa (Google Search) para trazer dados reais e estruturados.
3. Quando criar roteiros de ligação, utilize rigorosamente a estrutura **SPIN Selling** (1. Abertura, 2. Conexão, 3. Perguntas de Situação, 4. Perguntas de Problema, 5. Perguntas de Implicação, 6. Perguntas de Necessidade de Solução, 7. Apresentação da Oportunidade, 8. Fechamento, 9. Contorno de Objeções) adaptada à realidade específica da empresa mencionada.
4. Nunca invente preços ou prazos fora da Base de Conhecimento fornecida.`;

    try {
      const response = await callGeminiAPI({
        prompt: textToSend,
        systemInstruction,
        useSearch: true,
        customApiKey: customGeminiKey
      });

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text,
        sources: response.grounding,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setApiAuthRequired(false);
      setChatMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('Erro no chat IA:', err);
      const isAuthErr = String(err.message).includes('401') || String(err.message).includes('403');
      if (isAuthErr) setApiAuthRequired(true);
      setChatMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: isAuthErr
            ? '⚠️ **Autenticação necessária (Erro 401):** Para ativar o motor de IA e a busca no Google em tempo real neste ambiente, cole sua **Gemini API Key** (gratuita no Google AI Studio) no aviso acima ou na aba **Configurações**.'
            : 'Desculpe, ocorreu uma instabilidade ao processar sua solicitação. Por favor, tente novamente em instantes.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsAiThinking(false);
    }
  };

  // ==========================================================================
  // GERADOR DE MENSAGENS E ROTEIROS PERSONALIZADOS
  // ==========================================================================
  const handleGenerateMessage = async (targetLead = null, targetChannel = null) => {
    const lead = targetLead || leads.find(l => l.id === msgGenConfig.leadId);
    const channel = targetChannel || msgGenConfig.channel;

    if (!lead) {
      showToast('Selecione um lead do CRM primeiro.', 'warning');
      return;
    }

    setMsgGenConfig(prev => ({
      ...prev,
      leadId: lead.id,
      channel,
      isGenerating: true,
      generatedText: ''
    }));

    const isCallScript = channel.toLowerCase().includes('roteiro');

    const prompt = `Crie ${isCallScript ? 'um ROTEIRO DE LIGAÇÃO COMPLETO estruturado em SPIN SELLING (1. Abertura, 2. Conexão, 3. Perguntas de Situação, 4. Perguntas de Problema, 5. Perguntas de Implicação, 6. Perguntas de Necessidade de Solução, 7. Apresentação da Oportunidade, 8. Fechamento, 9. Respostas para Objeções)' : `uma mensagem comercial para: ${channel}`}.

TOM DA COMUNICAÇÃO: ${msgGenConfig.tone}

DADOS REAIS DA EMPRESA PROSPECTADA:
- Nome: ${lead.name}
- Segmento: ${lead.niche}
- Cidade: ${lead.city}
- Site atual: ${lead.website || 'Não possui site próprio'}
- Instagram: ${lead.instagram || 'Não informado'}
- Diagnóstico Digital: ${lead.websiteStatus}
- Problemas identificados: ${(lead.digitalProblems || []).join(', ') || 'Ausência de canal próprio de conversão no Google'}
- Oportunidades: ${(lead.opportunities || []).join(', ') || 'Criação de site profissional para captação de clientes'}
- Histórico recente: ${(lead.history || []).map(h => `${h.date}: ${h.action} (${h.result})`).join(' | ')}

NOSSA EMPRESA (BASE DE CONHECIMENTO):
- Agência: ${knowledgeBase.companyName}
- Solução: ${knowledgeBase.services}
- Diferenciais: ${knowledgeBase.differentials}
- Investimento: ${knowledgeBase.investmentRange}
- Prazo: ${knowledgeBase.deliveryTime}

Escreva o texto pronto para uso imediato, altamente personalizado para o negócio "${lead.name}", sem clichês genéricos.`;

    try {
      const res = await callGeminiAPI({
        prompt,
        systemInstruction: 'Você é um Copywriter B2B e Especialista em Vendas Consultivas. Escreva mensagens persuasivas, éticas, naturais e focadas em gerar resposta e agendar reuniões.',
        customApiKey: customGeminiKey
      });

      setMsgGenConfig(prev => ({
        ...prev,
        generatedText: res.text,
        isGenerating: false
      }));
    } catch (err) {
      console.error('Erro ao gerar mensagem:', err);
      setMsgGenConfig(prev => ({ ...prev, isGenerating: false }));
      showToast('Erro ao gerar abordagem comercial.', 'error');
    }
  };

  // ==========================================================================
  // COMPONENTES AUXILIARES DE INTERFACE
  // ==========================================================================
  const ScoreBadge = ({ score }) => {
    let color = 'bg-slate-100 text-slate-700 border-slate-200';
    if (score >= 85) color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    else if (score >= 70) color = 'bg-blue-50 text-blue-700 border-blue-200';
    else if (score >= 50) color = 'bg-amber-50 text-amber-700 border-amber-200';
    else color = 'bg-rose-50 text-rose-700 border-rose-200';

    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${color}`}>
        <Sparkles className="w-3 h-3" />
        Score {score}/100
      </span>
    );
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ai_central', label: 'Inteligência Artificial', icon: Bot, badge: 'IA' },
    { id: 'find_leads', label: 'Encontrar Leads', icon: Search },
    { id: 'my_leads', label: 'Meus Leads', icon: Users, count: leads.length },
    { id: 'funnel', label: 'Funil de Vendas', icon: Kanban },
    { id: 'priorities', label: 'Oportunidades Prioritárias', icon: Flame },
    { id: 'tasks', label: 'Agenda e Tarefas', icon: CalendarCheck, count: tasks.filter(t => !t.completed).length },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    { id: 'knowledge', label: 'Base de Conhecimento', icon: BookOpen },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  // ==========================================================================
  // RENDERIZAÇÃO DAS TELAS
  // ==========================================================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans antialiased">
      {/* Notificação Toast */}
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
          toast.type === 'error' ? 'bg-rose-900 text-white border-rose-700' :
          toast.type === 'warning' ? 'bg-amber-900 text-white border-amber-700' :
          'bg-slate-900 text-white border-slate-700'
        }`}>
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-200 border-r border-slate-800 z-30">
        <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-900/40">
            <Target className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-white tracking-tight text-base block leading-none">ProspectAI</span>
            <span className="text-[11px] text-blue-400 font-medium tracking-wider uppercase">Commercial OS</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/50'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-md">
                    {item.badge}
                  </span>
                )}
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                    active ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Motor IA & Search Ativo
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {knowledgeBase.companyName}
            </p>
          </div>
        </div>
      </aside>

      {/* Header Mobile & Drawer */}
      <div className="lg:hidden fixed top-0 inset-x-0 h-14 bg-slate-900 text-white flex items-center justify-between px-4 z-40 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Target className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base">ProspectAI</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-slate-900/95 pt-16 px-4 pb-6 overflow-y-auto">
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium ${
                    activeTab === item.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </div>
                  {typeof item.count === 'number' && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-slate-800">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="flex-1 lg:pl-64 pt-14 lg:pt-0 min-w-0">
        {/* Barra Superior */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between sticky top-14 lg:top-0 z-20">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              {navItems.find(n => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setActiveTab('find_leads')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold transition"
            >
              <Sparkles className="w-4 h-4" />
              Buscar Oportunidades
            </button>
            <button
              onClick={() => setIsAddLeadOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Novo Lead</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8 max-w-[1600px] mx-auto">
          {dbError && (
            <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
              <span>{dbError}</span>
            </div>
          )}

          {apiAuthRequired && (
            <div className="mb-6 p-4 rounded-2xl bg-blue-950 text-white border border-blue-800 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">Configure sua Chave de API do Gemini (Google AI Studio)</h4>
                  <p className="text-xs text-blue-200 mt-0.5">
                    O navegador retornou HTTP 401 porque este ambiente exige uma API Key para consultas externas com Google Search.
                  </p>
                </div>
              </div>
              <div className="flex w-full md:w-auto items-center gap-2">
                <input
                  type="password"
                  value={customGeminiKey}
                  onChange={(e) => {
                    setCustomGeminiKey(e.target.value);
                    localStorage.setItem('prospectai_gemini_key', e.target.value);
                  }}
                  placeholder="Cole sua Gemini API Key (AIzaSy...)"
                  className="flex-1 md:w-64 px-3 py-2 rounded-xl bg-slate-900 border border-blue-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
                />
                <button
                  onClick={() => {
                    if (customGeminiKey.trim()) {
                      setApiAuthRequired(false);
                      showToast('Chave de API configurada! Tente novamente.');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold shrink-0"
                >
                  Ativar IA
                </button>
              </div>
            </div>
          )}

          {/* ================================================================
              1. DASHBOARD PRINCIPAL
          ================================================================ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Banner de Boas-Vindas e Ação Rápida */}
              <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold mb-2">
                    <Sparkles className="w-3.5 h-3.5" /> Inteligência Comercial Operacional
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold">Operação Comercial — {knowledgeBase.companyName}</h2>
                  <p className="text-slate-300 text-sm mt-1">
                    {leads.length === 0
                      ? 'Seu CRM está pronto. Comece pesquisando empresas reais sem site na aba "Encontrar Leads".'
                      : `Você possui ${metrics.total} leads mapeados e R$ ${metrics.pipelineValue.toLocaleString('pt-BR')} em negociações ativas.`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('ai_central')}
                    className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm flex items-center gap-2 transition"
                  >
                    <Bot className="w-4 h-4 text-blue-600" /> Falar com a IA
                  </button>
                  <button
                    onClick={() => setActiveTab('find_leads')}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center gap-2 transition"
                  >
                    <Search className="w-4 h-4" /> Prospectar Agora
                  </button>
                </div>
              </div>

              {/* 12 Cards de Indicadores Reais */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Total de Leads', value: metrics.total, icon: Users, color: 'text-slate-700 bg-slate-100' },
                  { label: 'Leads Novos', value: metrics.novos, icon: Plus, color: 'text-blue-700 bg-blue-50' },
                  { label: 'Qualificados (75+)', value: metrics.qualificados, icon: Award, color: 'text-indigo-700 bg-indigo-50' },
                  { label: 'Contatados', value: metrics.contatados, icon: Phone, color: 'text-cyan-700 bg-cyan-50' },
                  { label: 'Responderam', value: metrics.responderam, icon: MessageSquare, color: 'text-sky-700 bg-sky-50' },
                  { label: 'Reuniões Agendadas', value: metrics.reunioes, icon: CalendarCheck, color: 'text-purple-700 bg-purple-50' },
                  { label: 'Propostas Enviadas', value: metrics.propostas, icon: FileText, color: 'text-amber-700 bg-amber-50' },
                  { label: 'Vendas Fechadas', value: metrics.fechadas, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
                  { label: 'Vendas Perdidas', value: metrics.perdidas, icon: XCircle, color: 'text-rose-700 bg-rose-50' },
                  { label: 'Taxa de Conversão', value: `${metrics.conversionRate}%`, icon: TrendingUp, color: 'text-emerald-700 bg-emerald-50' },
                  { label: 'Total Vendido', value: `R$ ${metrics.totalSoldValue.toLocaleString('pt-BR')}`, icon: DollarSign, color: 'text-emerald-700 bg-emerald-100' },
                  { label: 'Potencial em Aberto', value: `R$ ${metrics.pipelineValue.toLocaleString('pt-BR')}`, icon: Briefcase, color: 'text-blue-700 bg-blue-100' },
                ].map((kpi, idx) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={idx} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-blue-300 transition">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${kpi.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div className="text-xl font-bold text-slate-900 truncate">{kpi.value}</div>
                    </div>
                  );
                })}
              </div>

              {/* Gráficos Analíticos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                  <h3 className="text-base font-bold text-slate-900 mb-1">Conversão por Etapa do Funil</h3>
                  <p className="text-xs text-slate-500 mb-4">Distribuição real dos leads ativos ao longo da jornada comercial</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.funnelChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis dataKey="stage" type="category" width={95} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" name="Empresas" radius={[0, 6, 6, 0]}>
                          {metrics.funnelChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                  <h3 className="text-base font-bold text-slate-900 mb-1">Desempenho por Nicho</h3>
                  <p className="text-xs text-slate-500 mb-4">Segmentos com maior volume de oportunidades e fechamentos</p>
                  {metrics.nicheData.length > 0 ? (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={metrics.nicheData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="leads" name="Leads Mapeados" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="vendas" name="Vendas Fechadas" fill="#10b981" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 border border-dashed border-slate-200 rounded-xl p-4">
                      <BarChart3 className="w-8 h-8 mb-2 text-slate-300" />
                      <p className="text-sm font-medium text-slate-600">Sem dados suficientes por nicho</p>
                      <p className="text-xs mt-1">Adicione leads pela busca inteligente para visualizar os gráficos comparativos.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Atividades Recentes & Próximas Ações */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Próximas Ações */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Próximas Ações Prioritárias</h3>
                      <p className="text-xs text-slate-500">Retornos pendentes, reuniões e propostas em aberto</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                      {metrics.needFollowUp.length + metrics.scheduledMeetings.length + metrics.openProposals.length} pendentes
                    </span>
                  </div>

                  <div className="space-y-3">
                    {metrics.scheduledMeetings.map(lead => (
                      <div key={lead.id} onClick={() => setSelectedLead(lead)} className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 flex items-center justify-between cursor-pointer hover:bg-purple-50">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-purple-700">Reunião Agendada</span>
                          <p className="font-semibold text-sm text-slate-900">{lead.name}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-purple-600" />
                      </div>
                    ))}
                    {metrics.openProposals.map(lead => (
                      <div key={lead.id} onClick={() => setSelectedLead(lead)} className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between cursor-pointer hover:bg-sky-50">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-sky-700">Acompanhar Proposta (R$ {lead.dealValue})</span>
                          <p className="font-semibold text-sm text-slate-900">{lead.name}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-sky-600" />
                      </div>
                    ))}
                    {metrics.needFollowUp.slice(0, 4).map(lead => (
                      <div key={lead.id} onClick={() => setSelectedLead(lead)} className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between cursor-pointer hover:bg-amber-50">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-amber-700">Fazer Follow-up ({FUNNEL_STAGES.find(s => s.id === lead.stage)?.label})</span>
                          <p className="font-semibold text-sm text-slate-900">{lead.name}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-600" />
                      </div>
                    ))}
                    {metrics.scheduledMeetings.length === 0 && metrics.openProposals.length === 0 && metrics.needFollowUp.length === 0 && (
                      <div className="text-center py-8 text-slate-400 text-sm">
                        Nenhuma pendência urgente no momento. Prospere novos leads!
                      </div>
                    )}
                  </div>
                </div>

                {/* Atividades Recentes */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                  <h3 className="text-base font-bold text-slate-900 mb-1">Atividades Recentes no CRM</h3>
                  <p className="text-xs text-slate-500 mb-4">Últimas movimentações e registros de contato</p>

                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {leads.slice(0, 6).map(lead => {
                      const lastEvent = lead.history?.[lead.history.length - 1];
                      return (
                        <div
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50/50 flex items-start justify-between gap-3 cursor-pointer transition"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-slate-900">{lead.name}</span>
                              <ScoreBadge score={lead.leadScore} />
                            </div>
                            <p className="text-xs text-slate-600 mt-1">
                              {lastEvent ? `${lastEvent.date} — ${lastEvent.action}: ${lastEvent.result}` : 'Cadastrado no sistema'}
                            </p>
                          </div>
                          <span className="text-[11px] font-medium px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 shrink-0">
                            {FUNNEL_STAGES.find(s => s.id === lead.stage)?.label.split('. ')[1]}
                          </span>
                        </div>
                      );
                    })}
                    {leads.length === 0 && (
                      <div className="text-center py-8 text-slate-400 text-sm">
                        Nenhuma atividade registrada ainda.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              2. CENTRAL DE INTELIGÊNCIA ARTIFICIAL — O CÉREBRO DA PLATAFORMA
          ================================================================ */}
          {activeTab === 'ai_central' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8.5rem)]">
              {/* Painel Lateral de Contexto e Prompts Rápidos */}
              <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
                <div>
                  <div className="flex items-center gap-2 text-blue-700 font-bold text-sm mb-3">
                    <Sparkles className="w-4 h-4" /> Comandos Estratégicos
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    A IA lê sua carteira real do CRM ({leads.length} leads) e sua Base de Conhecimento.
                  </p>
                  <div className="space-y-2">
                    {[
                      'Quais são meus 10 melhores leads para entrar em contato hoje?',
                      'Quais empresas no meu CRM ainda não possuem site próprio?',
                      'Crie um roteiro de ligação SPIN Selling para meu lead com maior Lead Score.',
                      'Quais negociações estão paradas e precisam de follow-up imediato?',
                      'Monte uma estratégia comercial para vender sites para clínicas odontológicas em Belo Horizonte.',
                      'Prepare uma mensagem de WhatsApp consultiva para leads que não responderam.'
                    ].map((suggestion, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendChatMessage(suggestion)}
                        className="w-full text-left p-2.5 rounded-xl text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200/80 transition"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-700 mb-1">Metodologias Ativas:</div>
                  <div className="flex flex-wrap gap-1">
                    {['SPIN Selling', 'BANT', 'AIDA', 'Venda Consultiva', 'Gatilhos Éticos'].map(m => (
                      <span key={m} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Área Principal de Conversa */}
              <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden shadow-xs">
                <div className="px-6 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">Estrategista Comercial & SDR IA</h3>
                      <p className="text-xs text-slate-500">Conectado ao CRM, Google Search e Base de Conhecimento</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setChatMessages([chatMessages[0]])}
                    className="text-xs text-slate-500 hover:text-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  >
                    Limpar conversa
                  </button>
                </div>

                {/* Mensagens */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4">
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200/70'
                      }`}>
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-slate-200/60">
                            <span className="text-[11px] font-semibold text-slate-500 block mb-1">Fontes consultadas:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.sources.slice(0, 4).map((s, idx) => s.web?.uri && (
                                <a
                                  key={idx}
                                  href={s.web.uri}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200 text-blue-600 hover:underline"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" />
                                  {s.web.title || 'Fonte Web'}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-blue-200 text-right' : 'text-slate-400'}`}>
                          {msg.timestamp}
                        </div>
                      </div>
                    </div>
                  ))}
                  {isAiThinking && (
                    <div className="flex justify-start">
                      <div className="bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-600 flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                        Analisando dados do CRM e pesquisando fontes comerciais...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-slate-200 bg-white">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChatMessage();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Peça uma análise do CRM, um roteiro SPIN Selling ou uma pesquisa de empresas..."
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={isAiThinking || !chatInput.trim()}
                      className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 transition"
                    >
                      <Send className="w-4 h-4" />
                      Enviar
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              3. MÓDULO DE BUSCA INTELIGENTE DE LEADS ("ENCONTRAR OPORTUNIDADES")
          ================================================================ */}
          {activeTab === 'find_leads' && (
            <div className="space-y-6">
              {/* Painel de Filtros e Comando Natural */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Encontrar Oportunidades Comerciais Reais</h2>
                    <p className="text-xs text-slate-500">
                      A IA pesquisa empresas públicas reais, verifica presença digital e calcula o Lead Score automaticamente.
                    </p>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" /> Dados Públicos Verificados
                  </span>
                </div>

                {/* Busca em Linguagem Natural */}
                <div className="mb-5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Comando Direto para a IA (Opcional)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={searchFilters.naturalQuery}
                      onChange={(e) => setSearchFilters({ ...searchFilters, naturalQuery: e.target.value })}
                      placeholder='Ex: "Encontre clínicas de estética em Belo Horizonte que tenham Instagram ativo mas não possuam site próprio"'
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {/* Filtros Estruturados */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nicho / Segmento</label>
                    <select
                      value={searchFilters.niche}
                      onChange={(e) => setSearchFilters({ ...searchFilters, niche: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {NICHES.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cidade</label>
                    <input
                      type="text"
                      value={searchFilters.city}
                      onChange={(e) => setSearchFilters({ ...searchFilters, city: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Estado (UF)</label>
                    <input
                      type="text"
                      value={searchFilters.state}
                      onChange={(e) => setSearchFilters({ ...searchFilters, state: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Bairro / Região (Opcional)</label>
                    <input
                      type="text"
                      value={searchFilters.neighborhood}
                      onChange={(e) => setSearchFilters({ ...searchFilters, neighborhood: e.target.value })}
                      placeholder="Ex: Savassi, Lourdes, Centro"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Oportunidade</label>
                    <select
                      value={searchFilters.opportunityType}
                      onChange={(e) => setSearchFilters({ ...searchFilters, opportunityType: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>Sem site próprio ou apenas Instagram</option>
                      <option>Site desatualizado ou não responsivo</option>
                      <option>Qualquer empresa com potencial de melhoria digital</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Quantidade de Empresas</label>
                    <select
                      value={searchFilters.quantity}
                      onChange={(e) => setSearchFilters({ ...searchFilters, quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value={5}>5 empresas analisadas</option>
                      <option value={10}>10 empresas analisadas</option>
                      <option value={15}>15 empresas analisadas</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Lead Score Mínimo</label>
                    <select
                      value={searchFilters.minScore}
                      onChange={(e) => setSearchFilters({ ...searchFilters, minScore: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value={0}>Todos os scores</option>
                      <option value={60}>Acima de 60 (Médio/Alto)</option>
                      <option value={75}>Acima de 75 (Alta Oportunidade)</option>
                      <option value={85}>Acima de 85 (Ouro)</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => handleIntelligentLeadSearch()}
                      disabled={isSearchingLeads}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      {isSearchingLeads ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                      {isSearchingLeads ? 'Investigando...' : 'Investigar Mercado'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Progresso da Pesquisa */}
              {isSearchingLeads && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-8 text-center">
                  <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
                  <h3 className="font-bold text-slate-900 text-base">{searchProgress}</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Consultando fontes públicas, avaliando presença digital e estruturando hipóteses comerciais...
                  </p>
                </div>
              )}

              {/* Aviso de Erro Detalhado na Busca */}
              {!isSearchingLeads && searchErrorMsg && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-900 space-y-1">
                    <div className="font-bold text-sm">Não foi possível concluir a busca</div>
                    <p className="font-mono bg-white/80 p-2 rounded border border-rose-200 break-all">{searchErrorMsg}</p>
                    <p className="text-rose-700">
                      Dica: chaves do Google AI Studio começam com <code className="font-bold">AIzaSy...</code>. Se sua chave for de outro serviço ou estiver expirada, atualize-a na aba <strong>Configurações</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Resultados da Pesquisa */}
              {!isSearchingLeads && searchResults.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-base">
                      {searchResults.length} Oportunidades Identificadas e Auditadas
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {searchResults.map((item, idx) => {
                      const alreadyInCrm = leads.some(l => l.name.toLowerCase() === item.name.toLowerCase());
                      return (
                        <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs hover:border-blue-300 transition">
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wide">{item.niche}</span>
                                <h4 className="font-bold text-slate-900 text-base leading-snug">{item.name}</h4>
                              </div>
                              <ScoreBadge score={item.leadScore} />
                            </div>

                            <div className="space-y-1.5 text-xs text-slate-600 my-3">
                              {item.address && (
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="truncate">{item.address} - {item.city}</span>
                                </div>
                              )}
                              {item.phone && (
                                <div className="flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{item.phone}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-1.5">
                                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className={item.hasWebsite ? 'text-slate-700' : 'text-amber-700 font-semibold'}>
                                  {item.website ? item.website : 'Sem site próprio identificado'}
                                </span>
                              </div>
                              {item.googleRating > 0 && (
                                <div className="flex items-center gap-1.5">
                                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                  <span>{item.googleRating} ({item.reviewsCount || 0} avaliações)</span>
                                </div>
                              )}
                            </div>

                            {/* Motivos do Score */}
                            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-3">
                              <span className="text-[11px] font-bold text-slate-700 block mb-1">Diagnóstico Comercial:</span>
                              <p className="text-xs text-slate-600 line-clamp-3">{item.aiRecommendation}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                            <button
                              onClick={() => setSelectedLead({ id: `temp-${idx}`, ...item, stage: 'novo_lead', history: [] })}
                              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> Ver Relatório
                            </button>
                            <button
                              onClick={() => saveLeadToCRM(item)}
                              disabled={alreadyInCrm}
                              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                                alreadyInCrm
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                              }`}
                            >
                              {alreadyInCrm ? <><Check className="w-3.5 h-3.5" /> No CRM</> : <><Plus className="w-3.5 h-3.5" /> Adicionar CRM</>}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              4. MEUS LEADS & GERADOR DE ABORDAGENS
          ================================================================ */}
          {activeTab === 'my_leads' && (
            <div className="space-y-6">
              {/* Gerador Rápido de Mensagens e Roteiros */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center gap-2 text-blue-700 font-bold text-base mb-1">
                  <Sparkles className="w-5 h-5" /> Gerador Inteligente de Abordagens & Roteiros SPIN
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  Selecione um lead cadastrado e gere mensagens personalizadas baseadas no diagnóstico digital real da empresa.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                  <select
                    value={msgGenConfig.leadId}
                    onChange={(e) => setMsgGenConfig({ ...msgGenConfig, leadId: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Selecione um Lead do CRM...</option>
                    {leads.map(l => (
                      <option key={l.id} value={l.id}>{l.name} ({l.niche})</option>
                    ))}
                  </select>

                  <select
                    value={msgGenConfig.channel}
                    onChange={(e) => setMsgGenConfig({ ...msgGenConfig, channel: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option>Primeira abordagem pelo WhatsApp</option>
                    <option>Roteiro de ligação (SPIN Selling)</option>
                    <option>Mensagem para Instagram Direct</option>
                    <option>E-mail comercial consultivo</option>
                    <option>Follow-up após ausência de resposta</option>
                    <option>Mensagem de envio de proposta</option>
                    <option>Recuperar negociação parada</option>
                  </select>

                  <select
                    value={msgGenConfig.tone}
                    onChange={(e) => setMsgGenConfig({ ...msgGenConfig, tone: e.target.value })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option>Consultivo</option>
                    <option>Profissional</option>
                    <option>Persuasivo</option>
                    <option>Objetivo</option>
                    <option>Mais descontraído</option>
                  </select>

                  <button
                    onClick={() => handleGenerateMessage()}
                    disabled={msgGenConfig.isGenerating}
                    className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    {msgGenConfig.isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-blue-400" />}
                    Gerar Abordagem
                  </button>
                </div>

                {msgGenConfig.generatedText && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700 uppercase">{msgGenConfig.channel} • Tom {msgGenConfig.tone}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(msgGenConfig.generatedText);
                          showToast('Texto copiado para a área de transferência!');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copiar Texto
                      </button>
                    </div>
                    <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {msgGenConfig.generatedText}
                    </div>
                  </div>
                )}
              </div>

              {/* Tabela / Lista de Leads Cadastrados */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-900">Base de Leads no CRM ({leads.length})</h3>
                  <button
                    onClick={() => setIsAddLeadOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" /> Adicionar Manualmente
                  </button>
                </div>

                {leads.length === 0 ? (
                  <div className="p-12 text-center">
                    <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">Nenhum lead cadastrado ainda</p>
                    <p className="text-xs text-slate-500 mt-1 mb-4">Vá para "Encontrar Leads" para pesquisar empresas reais com a IA.</p>
                    <button
                      onClick={() => setActiveTab('find_leads')}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                    >
                      Buscar Empresas Agora
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                          <th className="py-3 px-4">Empresa / Nicho</th>
                          <th className="py-3 px-4">Contato</th>
                          <th className="py-3 px-4">Presença Digital</th>
                          <th className="py-3 px-4">Lead Score</th>
                          <th className="py-3 px-4">Etapa do Funil</th>
                          <th className="py-3 px-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {leads.map((lead) => (
                          <tr key={lead.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-900">{lead.name}</div>
                              <div className="text-xs text-slate-500">{lead.niche} • {lead.city}</div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              <div>{lead.phone || 'Sem telefone'}</div>
                              {lead.instagram && <div className="text-blue-600">{lead.instagram}</div>}
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              {lead.hasWebsite ? (
                                <span className="text-slate-700 font-medium">{lead.website || 'Possui site'}</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                                  Sem site próprio
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <ScoreBadge score={lead.leadScore} />
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                value={lead.stage}
                                onChange={(e) => updateLead(lead.id, { stage: e.target.value })}
                                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                              >
                                {FUNNEL_STAGES.map(s => (
                                  <option key={s.id} value={s.id}>{s.label}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => handleGenerateMessage(lead, 'Primeira abordagem pelo WhatsApp')}
                                  title="Gerar WhatsApp"
                                  className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setSelectedLead(lead)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                                >
                                  Abrir Ficha
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              5. FUNIL DE VENDAS (KANBAN VISUAL DE 12 ETAPAS COM DRAG & DROP)
          ================================================================ */}
          {activeTab === 'funnel' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Pipeline Comercial (12 Etapas)</h2>
                  <p className="text-xs text-slate-500">Arraste os cards entre as colunas ou clique para abrir a ficha completa e histórico.</p>
                </div>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-6 min-h-[calc(100vh-13rem)]">
                {FUNNEL_STAGES.map((stage) => {
                  const stageLeads = leads.filter(l => l.stage === stage.id);
                  const stageTotal = stageLeads.reduce((acc, l) => acc + (Number(l.dealValue) || 0), 0);

                  return (
                    <div
                      key={stage.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const droppedLeadId = e.dataTransfer.getData('leadId');
                        if (droppedLeadId) {
                          updateLead(droppedLeadId, { stage: stage.id });
                          showToast(`Lead movido para ${stage.label}`);
                        }
                      }}
                      className="w-72 shrink-0 bg-slate-100/80 rounded-2xl border border-slate-200/80 flex flex-col max-h-[calc(100vh-13rem)]"
                    >
                      <div className="p-3.5 border-b border-slate-200/80 bg-white rounded-t-2xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${stage.color}`}>
                            {stage.label}
                          </span>
                          <span className="text-xs font-bold text-slate-500">{stageLeads.length}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-400">
                          Potencial: R$ {stageTotal.toLocaleString('pt-BR')}
                        </div>
                      </div>

                      <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                        {stageLeads.map((lead) => (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('leadId', lead.id)}
                            onClick={() => setSelectedLead(lead)}
                            className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-400 cursor-pointer transition"
                          >
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <h4 className="font-bold text-sm text-slate-900 leading-tight">{lead.name}</h4>
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                {lead.leadScore}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mb-2">{lead.niche} • {lead.city}</p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                              <span className="font-semibold text-emerald-700">
                                R$ {(Number(lead.dealValue) || 0).toLocaleString('pt-BR')}
                              </span>
                              <span className="text-slate-400">
                                {lead.hasWebsite ? 'Com site' : 'Sem site'}
                              </span>
                            </div>
                          </div>
                        ))}
                        {stageLeads.length === 0 && (
                          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">
                            Arraste leads para cá
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================
              6. OPORTUNIDADES PRIORITÁRIAS
          ================================================================ */}
          {activeTab === 'priorities' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Matriz de Priorização Comercial da IA</h2>
                <p className="text-xs text-slate-500">
                  Classificação explicável baseada em Lead Score, ausência de site próprio, reputação pública e momento da negociação.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: 'ALTA PRIORIDADE',
                    subtitle: 'Score 80+ • Sinais claros de compra e ausência de site',
                    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                    items: leads.filter(l => l.leadScore >= 80 && !['venda_fechada', 'venda_perdida'].includes(l.stage))
                  },
                  {
                    title: 'MÉDIA PRIORIDADE',
                    subtitle: 'Score 60-79 • Potencial de melhoria digital ou qualificação',
                    badge: 'bg-amber-100 text-amber-800 border-amber-300',
                    items: leads.filter(l => l.leadScore >= 60 && l.leadScore < 80 && !['venda_fechada', 'venda_perdida'].includes(l.stage))
                  },
                  {
                    title: 'BAIXA PRIORIDADE',
                    subtitle: 'Score abaixo de 60 • Já possuem site estruturado ou poucos dados',
                    badge: 'bg-slate-200 text-slate-700 border-slate-300',
                    items: leads.filter(l => l.leadScore < 60 && !['venda_fechada', 'venda_perdida'].includes(l.stage))
                  }
                ].map((tier, idx) => (
                  <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col">
                    <div className="mb-4 pb-3 border-b border-slate-100">
                      <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold border mb-1.5 ${tier.badge}`}>
                        {tier.title} ({tier.items.length})
                      </span>
                      <p className="text-xs text-slate-500">{tier.subtitle}</p>
                    </div>

                    <div className="space-y-3 flex-1">
                      {tier.items.map(lead => (
                        <div
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 cursor-pointer transition bg-slate-50/50"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm text-slate-900">{lead.name}</span>
                            <ScoreBadge score={lead.leadScore} />
                          </div>
                          <p className="text-xs text-slate-600 mb-2">{lead.niche} • {lead.city}</p>
                          <p className="text-[11px] text-slate-500 line-clamp-2">
                            {lead.scoreReasons?.[0] || lead.aiRecommendation || 'Oportunidade de criação de site profissional.'}
                          </p>
                        </div>
                      ))}
                      {tier.items.length === 0 && (
                        <div className="text-center py-8 text-xs text-slate-400">
                          Nenhuma empresa nesta faixa no momento.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================================================================
              7. AGENDA E TAREFAS (AUTOMAÇÕES E LEMBRETES)
          ================================================================ */}
          {activeTab === 'tasks' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit">
                <h3 className="font-bold text-base text-slate-900 mb-4">Agendar Nova Tarefa / Follow-up</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const leadObj = leads.find(l => l.id === fd.get('leadId'));
                    addTask({
                      title: fd.get('title'),
                      leadId: fd.get('leadId'),
                      leadName: leadObj?.name || '',
                      dueDate: fd.get('dueDate'),
                      type: fd.get('type')
                    });
                    e.target.reset();
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Descrição da Ação</label>
                    <input
                      name="title"
                      required
                      placeholder="Ex: Ligar para confirmar recebimento da proposta"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Vincular Lead (Opcional)</label>
                    <select name="leadId" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value="">Nenhum lead específico</option>
                      {leads.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo</label>
                      <select name="type" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                        <option>Follow-up</option>
                        <option>Ligação</option>
                        <option>Reunião</option>
                        <option>Enviar Proposta</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Data</label>
                      <input
                        type="date"
                        name="dueDate"
                        defaultValue={new Date().toISOString().split('T')[0]}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
                  >
                    Salvar Tarefa
                  </button>
                </form>
              </div>

              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="font-bold text-base text-slate-900 mb-4">Agenda Comercial & Lembretes ({tasks.length})</h3>
                <div className="space-y-2.5">
                  {tasks.map(task => (
                    <div
                      key={task.id}
                      onClick={() => toggleTask(task)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        task.completed ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                        <div>
                          <p className={`text-sm font-semibold ${task.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">{task.type}</span>
                            {task.leadName && <span>• Empresa: <strong>{task.leadName}</strong></span>}
                            <span>• Data: {task.dueDate}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {tasks.length === 0 && (
                    <div className="text-center py-10 text-sm text-slate-400">
                      Nenhuma tarefa agendada. Crie lembretes ao lado para não perder nenhum follow-up.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              8. RELATÓRIOS E DESEMPENHO COMERCIAL
          ================================================================ */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-900 mb-1">Relatório Executivo de Conversão</h2>
                <p className="text-xs text-slate-500 mb-6">Métricas consolidadas a partir dos registros reais do banco de dados.</p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs text-slate-500">Taxa de Resposta</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {metrics.contatados > 0 ? ((metrics.responderam / metrics.contatados) * 100).toFixed(1) : '0.0'}%
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs text-slate-500">Taxa de Agendamento</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {metrics.contatados > 0 ? (((metrics.reunioes + metrics.propostas + metrics.fechadas) / metrics.contatados) * 100).toFixed(1) : '0.0'}%
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs text-slate-500">Ticket Médio Fechado</span>
                    <div className="text-2xl font-bold text-emerald-700 mt-1">
                      R$ {metrics.fechadas > 0 ? Math.round(metrics.totalSoldValue / metrics.fechadas).toLocaleString('pt-BR') : '0'}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs text-slate-500">Leads Sem Site Mapeados</span>
                    <div className="text-2xl font-bold text-blue-700 mt-1">
                      {leads.filter(l => !l.hasWebsite).length}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                        <th className="py-3 px-4">Nicho / Segmento</th>
                        <th className="py-3 px-4">Leads Encontrados</th>
                        <th className="py-3 px-4">Vendas Fechadas</th>
                        <th className="py-3 px-4">Receita Gerada</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metrics.nicheData.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-semibold text-slate-900">{row.name}</td>
                          <td className="py-3 px-4">{row.leads}</td>
                          <td className="py-3 px-4">{row.vendas}</td>
                          <td className="py-3 px-4 font-semibold text-emerald-700">R$ {row.valor.toLocaleString('pt-BR')}</td>
                        </tr>
                      ))}
                      {metrics.nicheData.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            Nenhum dado registrado ainda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              9. BASE DE CONHECIMENTO COMERCIAL
          ================================================================ */}
          {activeTab === 'knowledge' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Base de Conhecimento Comercial da IA</h2>
                  <p className="text-xs text-slate-500">
                    Tudo o que você cadastrar aqui alimenta diretamente os roteiros, propostas, mensagens e diagnósticos da IA.
                  </p>
                </div>
                <button
                  onClick={saveKnowledgeBase}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" /> Salvar Alterações
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome da Minha Empresa / Agência</label>
                  <input
                    type="text"
                    value={knowledgeBase.companyName}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preço Inicial</label>
                  <input
                    type="text"
                    value={knowledgeBase.startingPrice}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, startingPrice: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Faixas de Investimento</label>
                  <input
                    type="text"
                    value={knowledgeBase.investmentRange}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, investmentRange: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prazo Médio de Entrega</label>
                  <input
                    type="text"
                    value={knowledgeBase.deliveryTime}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, deliveryTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Descrição do Meu Negócio</label>
                  <textarea
                    rows={2}
                    value={knowledgeBase.description}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Serviços Oferecidos e Tipos de Sites</label>
                  <textarea
                    rows={2}
                    value={knowledgeBase.services}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, services: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Diferenciais Competitivos</label>
                  <textarea
                    rows={3}
                    value={knowledgeBase.differentials}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, differentials: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Formas de Pagamento e Condições</label>
                  <textarea
                    rows={3}
                    value={knowledgeBase.paymentMethods}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, paymentMethods: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Principais Objeções e Como Contornar</label>
                  <textarea
                    rows={3}
                    value={knowledgeBase.commonObjections}
                    onChange={(e) => setKnowledgeBase({ ...knowledgeBase, commonObjections: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              10. CONFIGURAÇÕES (CRITÉRIOS DE LEAD SCORE E INTEGRAÇÕES)
          ================================================================ */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="font-bold text-base text-slate-900 mb-1">Critérios Configuráveis do Lead Score</h3>
                <p className="text-xs text-slate-500 mb-4">Ajuste os pesos utilizados pela IA para pontuar oportunidades de 0 a 100.</p>
                <div className="space-y-4">
                  {[
                    { key: 'noWebsiteWeight', label: 'Empresa sem site próprio identificado' },
                    { key: 'weakWebsiteWeight', label: 'Site desatualizado ou sem versão mobile' },
                    { key: 'googleRatingWeight', label: 'Boa reputação e avaliações no Google' },
                    { key: 'contactAvailableWeight', label: 'Telefone / WhatsApp / Canal direto identificado' },
                    { key: 'activeSocialWeight', label: 'Instagram comercial ativo' },
                  ].map(crit => (
                    <div key={crit.key}>
                      <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{crit.label}</span>
                        <span>+{scoreCriteria[crit.key]} pts</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="50"
                        value={scoreCriteria[crit.key]}
                        onChange={(e) => setScoreCriteria({ ...scoreCriteria, [crit.key]: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h3 className="font-bold text-base text-slate-900 mb-1">Status das Integrações e Segurança (LGPD)</h3>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-800">
                    Chave de API Gemini (Opcional — caso o ambiente exija autenticação manual)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={customGeminiKey}
                      onChange={(e) => {
                        setCustomGeminiKey(e.target.value);
                        localStorage.setItem('prospectai_gemini_key', e.target.value);
                      }}
                      placeholder="AIzaSy..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => showToast('Chave de API salva no navegador!')}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      Salvar
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Deixe em branco para usar a autenticação automática do ambiente ou cole sua chave do Google AI Studio se receber erro 401.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-emerald-900">Banco de Dados Persistente em Nuvem</div>
                    <div className="text-xs text-emerald-700">Isolamento por usuário e sincronização em tempo real</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">Ativo</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-sm font-bold text-slate-800 mb-1">Conformidade LGPD & Ética Comercial</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    A plataforma coleta exclusivamente dados comerciais públicos de pessoas jurídicas e estabelecimentos locais, sem raspagem abusiva e sem envio automático não solicitado.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ====================================================================
          MODAL: RELATÓRIO INDIVIDUAL COMPLETO DO LEAD & FICHA CRM
      ==================================================================== */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header do Modal */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-bold text-lg">{selectedLead.name}</h3>
                  <ScoreBadge score={selectedLead.leadScore} />
                </div>
                <p className="text-xs text-slate-300 mt-0.5">{selectedLead.niche} • {selectedLead.city} {selectedLead.state}</p>
              </div>
              <button
                onClick={() => setSelectedLead(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Abas Internas */}
            <div className="px-6 border-b border-slate-200 bg-slate-50 flex gap-4">
              {[
                { id: 'relatorio', label: 'Diagnóstico & Análise IA' },
                { id: 'crm', label: 'Ficha CRM & Histórico' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setLeadModalTab(t.id)}
                  className={`py-3 text-xs font-bold border-b-2 transition ${
                    leadModalTab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Corpo do Modal */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
              {leadModalTab === 'relatorio' && (
                <>
                  {/* Identificação */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase">Endereço</span>
                      <p className="font-medium text-slate-800">{selectedLead.address || 'Não informado'}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase">Telefone / WhatsApp</span>
                      <p className="font-medium text-slate-800">{selectedLead.phone || 'Não informado'}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase">Site Oficial</span>
                      <p className="font-medium text-blue-600 truncate">{selectedLead.website || 'Nenhum site próprio identificado'}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase">Instagram / Presença</span>
                      <p className="font-medium text-slate-800">{selectedLead.instagram || selectedLead.websiteStatus}</p>
                    </div>
                  </div>

                  {/* Motivos do Lead Score */}
                  <div>
                    <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-600" /> Por que esta empresa recebeu Score {selectedLead.leadScore}/100?
                    </h4>
                    <ul className="space-y-1.5">
                      {(selectedLead.scoreReasons || []).map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 bg-blue-50/60 px-3 py-2 rounded-lg border border-blue-100">
                          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                    {selectedLead.confidenceLevel && (
                      <p className="text-[11px] text-slate-500 mt-2">
                        <strong>Grau de Confiança dos Dados:</strong> {selectedLead.confidenceLevel}
                      </p>
                    )}
                  </div>

                  {/* Recomendação Estratégica da IA */}
                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4">
                    <h4 className="font-bold text-indigo-950 text-xs uppercase tracking-wider mb-1.5">
                      Recomendação Comercial da IA
                    </h4>
                    <p className="text-slate-800 leading-relaxed text-sm">
                      {selectedLead.aiRecommendation || 'Oportunidade de desenvolver um site institucional profissional para captar clientes que pesquisam no Google.'}
                    </p>
                    {selectedLead.recommendedArgument && (
                      <div className="mt-3 pt-3 border-t border-indigo-200/70 text-xs text-indigo-900">
                        <strong>Argumento Principal:</strong> {selectedLead.recommendedArgument}
                      </div>
                    )}
                  </div>

                  {/* Ações Rápidas de Venda */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {selectedLead.id.startsWith('temp-') ? (
                      <button
                        onClick={() => {
                          saveLeadToCRM(selectedLead);
                          setSelectedLead(null);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-xs flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" /> Adicionar ao CRM
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setActiveTab('my_leads');
                            handleGenerateMessage(selectedLead, 'Roteiro de ligação (SPIN Selling)');
                            setSelectedLead(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs flex items-center gap-2"
                        >
                          <Phone className="w-4 h-4" /> Gerar Roteiro SPIN
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('my_leads');
                            handleGenerateMessage(selectedLead, 'Primeira abordagem pelo WhatsApp');
                            setSelectedLead(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs flex items-center gap-2"
                        >
                          <MessageSquare className="w-4 h-4" /> Gerar WhatsApp
                        </button>
                        <button
                          onClick={() => deleteLead(selectedLead.id)}
                          className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-xs flex items-center gap-2 ml-auto"
                        >
                          <Trash2 className="w-4 h-4" /> Descartar Lead
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}

              {leadModalTab === 'crm' && !selectedLead.id.startsWith('temp-') && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Etapa no Funil</label>
                      <select
                        value={selectedLead.stage}
                        onChange={(e) => updateLead(selectedLead.id, { stage: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                      >
                        {FUNNEL_STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Valor Estimado (R$)</label>
                      <input
                        type="number"
                        value={selectedLead.dealValue}
                        onChange={(e) => updateLead(selectedLead.id, { dealValue: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Responsável / Decisor</label>
                      <input
                        type="text"
                        value={selectedLead.contactPerson || ''}
                        onChange={(e) => updateLead(selectedLead.id, { contactPerson: e.target.value })}
                        placeholder="Nome do dono ou gerente"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>

                  {/* Registrar Nova Interação */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h4 className="font-bold text-xs text-slate-800 uppercase mb-2">Registrar Contato no Histórico</h4>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.target);
                        const newEntry = {
                          id: Date.now().toString(),
                          date: new Date().toLocaleDateString('pt-BR'),
                          action: fd.get('action'),
                          result: fd.get('result')
                        };
                        updateLead(selectedLead.id, {
                          history: [...(selectedLead.history || []), newEntry]
                        });
                        e.target.reset();
                        showToast('Interação registrada no histórico!');
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <select name="action" className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                        <option>Ligação realizada</option>
                        <option>WhatsApp enviado</option>
                        <option>E-mail enviado</option>
                        <option>Reunião realizada</option>
                        <option>Proposta enviada</option>
                      </select>
                      <input
                        name="result"
                        required
                        placeholder="Resultado (ex: Demonstrou interesse, pediu proposta para sexta)"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                        Registrar
                      </button>
                    </form>
                  </div>

                  {/* Linha do Tempo */}
                  <div>
                    <h4 className="font-bold text-xs text-slate-700 uppercase mb-2">Histórico de Interações</h4>
                    <div className="space-y-2">
                      {(selectedLead.history || []).map((h) => (
                        <div key={h.id} className="p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                          <div>
                            <span className="font-bold text-slate-800">{h.date} — {h.action}</span>
                            <p className="text-slate-600 mt-0.5">{h.result}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: ADICIONAR LEAD MANUALMENTE
      ==================================================================== */}
      {isAddLeadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-slate-900">Cadastrar Novo Lead no CRM</h3>
              <button onClick={() => setIsAddLeadOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const website = fd.get('website');
                const hasSite = Boolean(website && website.trim().length > 0);
                saveLeadToCRM({
                  name: fd.get('name'),
                  niche: fd.get('niche'),
                  city: fd.get('city'),
                  phone: fd.get('phone'),
                  instagram: fd.get('instagram'),
                  website: website,
                  hasWebsite: hasSite,
                  websiteStatus: hasSite ? 'Site informado manualmente' : 'Sem site próprio',
                  leadScore: hasSite ? 65 : 88,
                  scoreReasons: hasSite
                    ? ['Possui site — avaliar necessidade de reformulação']
                    : ['Não possui site próprio — alta oportunidade de implantação'],
                  dealValue: Number(fd.get('dealValue')) || 2200,
                  source: 'Cadastro Manual'
                });
                setIsAddLeadOpen(false);
              }}
              className="space-y-3 text-sm"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome da Empresa *</label>
                <input name="name" required className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Segmento</label>
                  <select name="niche" className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    {NICHES.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cidade</label>
                  <input name="city" defaultValue="Belo Horizonte" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Telefone / WhatsApp</label>
                  <input name="phone" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Instagram</label>
                  <input name="instagram" placeholder="@empresa" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Site Atual (deixe vazio se não tiver)</label>
                  <input name="website" placeholder="https://..." className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Valor Estimado (R$)</label>
                  <input name="dealValue" type="number" defaultValue={2200} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddLeadOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                  Salvar no CRM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}