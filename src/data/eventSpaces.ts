export interface StructureServiceItem {
  id: string;
  icon: 'layout' | 'door' | 'monitor' | 'coffee' | 'bed' | 'handshake';
  title: string;
  description: string;
  scopeLabel: string;
}

export interface EventFormatCategory {
  id: string;
  number: string;
  title: string;
  summary: string;
  setupNote: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
}

export interface ContractingStep {
  number: string;
  title: string;
  description: string;
}

export interface ModularSpaceOption {
  id: string;
  label: string;
  title: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  imageAlt: string;
}

export const STRUCTURE_SERVICES: StructureServiceItem[] = [
  {
    id: 'salas-montagens',
    icon: 'layout',
    title: 'Salas e montagens flexíveis',
    description:
      'Espaços que podem ser preparados em diferentes disposições, como formato em U, escolar ou reunião executiva, ajustados ao perfil do seu encontro.',
    scopeLabel: 'Conforme formato contratado',
  },
  {
    id: 'foyer-recepcao',
    icon: 'door',
    title: 'Foyer e recepção de convidados',
    description:
      'Área dedicada no andar de eventos para credenciamento, acolhimento inicial e circulação confortável durante as pausas da programação.',
    scopeLabel: 'Integrado à área de eventos',
  },
  {
    id: 'audiovisual-basico',
    icon: 'monitor',
    title: 'Estrutura audiovisual básica',
    description:
      'Salas prontas para receber apresentações e recursos audiovisuais essenciais. Itens específicos são confirmados de acordo com a necessidade do evento.',
    scopeLabel: 'Sob consulta na proposta',
  },
  {
    id: 'gastronomia-coffee',
    icon: 'coffee',
    title: 'Alimentação e coffee break',
    description:
      'Apoio da cozinha e do restaurante do hotel para recepções, coffee breaks, almoços, jantares e momentos de confraternização.',
    scopeLabel: 'Contratado separadamente',
  },
  {
    id: 'hospedagem',
    icon: 'bed',
    title: 'Hospedagem no próprio hotel',
    description:
      'Apartamentos casal e triplo disponíveis para acomodar palestrantes, lideranças e equipes em encontros corporativos de um ou vários dias.',
    scopeLabel: 'Sob reserva e disponibilidade',
  },
  {
    id: 'suporte-equipe',
    icon: 'handshake',
    title: 'Atendimento e suporte da equipe',
    description:
      'Acompanhamento comercial próximo desde o orçamento e visita ao espaço até o alinhamento dos detalhes de preparação com a equipe do hotel.',
    scopeLabel: 'Incluído no atendimento',
  },
];

export const EVENT_FORMAT_CATEGORIES: EventFormatCategory[] = [
  {
    id: 'treinamentos',
    number: '01',
    title: 'Treinamentos e workshops corporativos',
    summary:
      'Ambientes reservados e organizados para capacitações presenciais, dinâmicas de equipe e encontros com foco em produtividade e troca prática.',
    setupNote: 'Montagens em formato escolar, em U ou conforme a dinâmica da turma.',
    imageUrl: '/assets/aistudio/image_6b770c8f.png',
    imageAlt: 'Sala de eventos do Blue Tree Towers Caxias do Sul organizada em formato U para treinamentos',
    imageCaption: 'Sala preparada em formato U para treinamentos e workshops',
  },
  {
    id: 'convencoes',
    number: '02',
    title: 'Convenções e reuniões empresariais',
    summary:
      'Estrutura acolhedora para reunir equipes comerciais, alinhar metas anuais e conduzir encontros institucionais com tranquilidade logística.',
    setupNote: 'Foyer para credenciamento e opções de apoio gastronômico sob consulta.',
    imageUrl: '/assets/aistudio/image_1cbfaf61.png',
    imageAlt: 'Foyer e recepção do andar de eventos Sala Ágata I e II no Blue Tree Towers Caxias do Sul',
    imageCaption: 'Foyer de eventos para recepção e credenciamento (Salas Ágata I e II)',
  },
  {
    id: 'lancamentos',
    number: '03',
    title: 'Lançamentos de produtos e marcas',
    summary:
      'Recepção contemporânea no lobby e salões versáteis para apresentar novidades a clientes, parceiros e convidados em um ambiente profissional.',
    setupNote: 'Possibilidade de ambientação dedicada e áreas sociais integradas.',
    imageUrl: '/assets/aistudio/image_0455cdc7.png',
    imageAlt: 'Lobby contemporâneo do Blue Tree Towers Caxias do Sul com iluminação escultural',
    imageCaption: 'Lobby contemporâneo para recepção de convidados e apresentações',
  },
  {
    id: 'palestras',
    number: '04',
    title: 'Palestras e conferências',
    summary:
      'Salas configuradas para receber apresentações de conteúdo, seminários e encontros de atualização com boa circulação e apoio de equipe.',
    setupNote: 'Disponibilidade de recursos audiovisuais básicos confirmada na proposta.',
    imageUrl: '/assets/aistudio/image_9a4511d7.png',
    imageAlt: 'Tainara Lopez cuidando da montagem da sala de eventos do hotel',
    imageCaption: 'Preparação cuidadosa da sala antes da chegada dos participantes',
  },
  {
    id: 'confraternizacoes',
    number: '05',
    title: 'Eventos de integração e confraternizações',
    summary:
      'Restaurante amplo, bar e lounge da lareira para celebrar resultados, promover networking e aproximar equipes em clima acolhedor.',
    setupNote: 'Opções de alimentos e bebidas personalizadas e contratadas à parte.',
    imageUrl: '/assets/aistudio/image_af43c38b.png',
    imageAlt: 'Restaurante do Blue Tree Towers Caxias do Sul com vigas de madeira e parede de tijolos',
    imageCaption: 'Restaurante e área de convivência para encontros e confraternizações',
  },
  {
    id: 'executivos',
    number: '06',
    title: 'Reuniões estratégicas e encontros executivos',
    summary:
      'Sala executiva com mesa ampla de madeira e poltronas confortáveis, ideal para conselhos, diretorias e decisões que pedem privacidade.',
    setupNote: 'Ambiente reservado para grupos menores e conversas estratégicas.',
    imageUrl: '/assets/aistudio/image_3da5969d.png',
    imageAlt: 'Sala executiva com mesa de madeira e poltronas confortáveis no Blue Tree Towers Caxias do Sul',
    imageCaption: 'Sala executiva para reuniões de diretoria e alinhamentos estratégicos',
  },
  {
    id: 'imersoes',
    number: '07',
    title: 'Cursos, imersões e encontros de vários dias',
    summary:
      'A combinação de salas de eventos, restaurante e hospedagem no mesmo endereço facilita a logística de agendas prolongadas e grupos de fora da cidade.',
    setupNote: 'Apartamentos casal e triplo disponíveis mediante reserva antecipada.',
    imageUrl: '/assets/aistudio/image_84a2bd4b.png',
    imageAlt: 'Apartamento casal moderno no Blue Tree Towers Caxias do Sul',
    imageCaption: 'Hospedagem no mesmo endereço para palestrantes e participantes',
  },
];

export const CONTRACTING_STEPS: ContractingStep[] = [
  {
    number: '1',
    title: 'Conte-nos sobre seu evento',
    description:
      'Informe a data prevista, o número estimado de participantes, o formato desejado e as necessidades iniciais do encontro.',
  },
  {
    number: '2',
    title: 'Receba uma proposta',
    description:
      'Apresentamos as possibilidades de espaços, configurações, estrutura e condições comerciais. Você também pode conhecer o ambiente em uma visita.',
  },
  {
    number: '3',
    title: 'Planejamento e realização',
    description:
      'Após a contratação, alinhamos todos os detalhes com a equipe responsável, acompanhando a organização e a preparação do espaço.',
  },
];

export const MODULAR_SPACES: ModularSpaceOption[] = [
  {
    id: 'agata-integravel',
    label: 'Salas Ágata I e II',
    title: 'Espaços integráveis com foyer dedicado',
    description:
      'No andar de eventos, as salas Ágata I e Ágata II podem ser avaliadas conforme a necessidade de cada encontro, permitindo adaptar o ambiente e ampliar a área quando integradas, além de contar com foyer para recepção e pausas.',
    highlights: [
      'Acesso direto pelo foyer de eventos',
      'Possibilidade de integração entre ambientes',
      'Orientação comercial para definir o melhor formato',
    ],
    imageUrl: '/assets/aistudio/image_1cbfaf61.png',
    imageAlt: 'Foyer e entrada das salas moduláveis Ágata I e II no Blue Tree Towers Caxias do Sul',
  },
  {
    id: 'montagem-u',
    label: 'Montagem flexível',
    title: 'Configuração adaptada à dinâmica do grupo',
    description:
      'A disposição de mesas e cadeiras é ajustada para favorecer a participação — seja em formato em U para treinamentos e debates ou em outras montagens adequadas ao objetivo do seu evento.',
    highlights: [
      'Formato em U para maior interação entre participantes',
      'Ambiente preparado com água, taças e apoio de mesa',
      'Definição conjunta da montagem antes do evento',
    ],
    imageUrl: '/assets/aistudio/image_6b770c8f.png',
    imageAlt: 'Sala configurada em formato U no Blue Tree Towers Caxias do Sul',
  },
  {
    id: 'sala-executiva',
    label: 'Sala Executiva',
    title: 'Privacidade e conforto para reuniões reservadas',
    description:
      'Para encontros de diretoria, comitês e alinhamentos estratégicos, a sala executiva oferece mesa ampla de madeira, poltronas confortáveis e atmosfera reservada dentro da estrutura do hotel.',
    highlights: [
      'Mesa única com pontos de energia embutidos',
      'Iluminação dedicada para foco e leitura',
      'Apoio próximo do restaurante e do lounge da lareira',
    ],
    imageUrl: '/assets/aistudio/image_3da5969d.png',
    imageAlt: 'Sala executiva com mesa de madeira maciça e poltronas no Blue Tree Towers Caxias do Sul',
  },
];

export function getEventCategoryById(
  id: string,
  categories: EventFormatCategory[] = EVENT_FORMAT_CATEGORIES,
): EventFormatCategory {
  return categories.find((item) => item.id === id) ?? categories[0];
}

export function getModularSpaceById(
  id: string,
  spaces: ModularSpaceOption[] = MODULAR_SPACES,
): ModularSpaceOption {
  return spaces.find((item) => item.id === id) ?? spaces[0];
}
