export interface HotelAssetOption {
  id: string;
  imageUrl: string;
  label: string;
  defaultCaption: string;
  alt: string;
}

export const TAINARA_PORTRAIT_OPTIONS: HotelAssetOption[] = [
  {
    id: 'tainara-atendimento',
    imageUrl: '/assets/aistudio/image_20b9a1be.png',
    label: 'Atendimento consultivo',
    defaultCaption: 'Atendimento próximo para planejar cada detalhe do seu evento.',
    alt: 'Tainara Lopez em reunião de atendimento consultivo com cliente usando pasta do Blue Tree Hotels',
  },
  {
    id: 'tainara-planejamento',
    imageUrl: '/assets/aistudio/image_1982f082.png',
    label: 'Planejamento',
    defaultCaption: 'Organização e acompanhamento completo de cada etapa.',
    alt: 'Tainara Lopez planejando e organizando eventos no notebook com uniforme do hotel',
  },
  {
    id: 'tainara-salao',
    imageUrl: '/assets/aistudio/image_9a4511d7.png',
    label: 'Montagem do salão',
    defaultCaption: 'Cuidado na preparação das mesas e recepção dos convidados.',
    alt: 'Tainara Lopez cuidando da montagem das mesas e taças na sala de eventos',
  },
  {
    id: 'tainara-recepcao',
    imageUrl: '/assets/aistudio/3ccee3af-654d-45e9-9b60-1e5085023158_b546a713.png',
    label: 'Recepção (coque)',
    defaultCaption: 'Pronta para receber seu evento no Blue Tree Towers Caxias do Sul.',
    alt: 'Tainara Lopez na recepção do Blue Tree Towers Caxias do Sul pronta para receber convidados',
  },
  {
    id: 'tainara-foyer',
    imageUrl: '/assets/aistudio/189e523b-a4cd-4ab3-ab74-f4d6894ed061_afd3aa31.png',
    label: 'Recepção (cachos)',
    defaultCaption: 'Acolhimento e dedicação em cada encontro realizado no hotel.',
    alt: 'Retrato de Tainara Lopez na recepção do Blue Tree Towers Caxias do Sul',
  },
  {
    id: 'tainara-lobby',
    imageUrl: '/assets/aistudio/ad517ee2-6838-48a9-aba3-81129343a2d5_10e01e2e.png',
    label: 'Retrato no lobby',
    defaultCaption: 'Setor de Eventos · Blue Tree Towers Caxias do Sul.',
    alt: 'Retrato de Tainara Lopez no lobby do Blue Tree Hotels',
  },
];

export const HOTEL_GALLERY_ITEMS: HotelAssetOption[] = [
  {
    id: 'fachada-dia',
    imageUrl: '/assets/aistudio/image_5c57dcc7.png',
    label: 'Fachada Blue Tree Towers',
    defaultCaption: 'Entrada acolhedora no Blue Tree Towers Caxias do Sul para receber seus convidados.',
    alt: 'Fachada e entrada principal do Blue Tree Towers Caxias do Sul durante o dia',
  },
  {
    id: 'lobby-contemporaneo',
    imageUrl: '/assets/aistudio/image_0455cdc7.png',
    label: 'Lobby contemporâneo',
    defaultCaption: 'Lobby amplo e contemporâneo para receber participantes com conforto desde a chegada.',
    alt: 'Lobby principal do hotel com iluminação escultural e sofás em azul-marinho',
  },
  {
    id: 'sala-executiva',
    imageUrl: '/assets/aistudio/image_3da5969d.png',
    label: 'Sala executiva',
    defaultCaption: 'Ambiente reservado para reuniões estratégicas, encontros executivos e decisões importantes.',
    alt: 'Sala executiva com mesa de madeira maciça e poltronas confortáveis',
  },
  {
    id: 'foyer-agata',
    imageUrl: '/assets/aistudio/image_1cbfaf61.png',
    label: 'Foyer e recepção de eventos',
    defaultCaption: 'Foyer preparado para credenciamento, recepção e pausas entre programações.',
    alt: 'Foyer e área de recepção do andar de eventos Sala Ágata I e II',
  },
  {
    id: 'restaurante-eventos',
    imageUrl: '/assets/aistudio/image_af43c38b.png',
    label: 'Restaurante e convivência',
    defaultCaption: 'Espaço gastronômico amplo para almoços, jantares e confraternizações.',
    alt: 'Restaurante do hotel com vigas de madeira curvas e parede de tijolos',
  },
  {
    id: 'lounge-lareira',
    imageUrl: '/assets/aistudio/image_10fe1e90.png',
    label: 'Lounge da lareira',
    defaultCaption: 'Um ambiente serrano acolhedor para conversas descontraídas e networking.',
    alt: 'Lounge com lareira, bar iluminado e poltronas confortáveis no lobby',
  },
  {
    id: 'bar-social',
    imageUrl: '/assets/aistudio/image_421c5189.png',
    label: 'Bar e área social',
    defaultCaption: 'Área social integrada para receber convidados antes ou depois do evento.',
    alt: 'Área social com bar e lareira no Blue Tree Towers Caxias do Sul',
  },
  {
    id: 'suite-hotel',
    imageUrl: '/assets/aistudio/image_84a2bd4b.png',
    label: 'Apartamento casal',
    defaultCaption: 'Conforto e tranquilidade para hospedar palestrantes, diretores e convidados.',
    alt: 'Apartamento moderno com cama de casal e decoração em azul no hotel',
  },
  {
    id: 'apartamento-triplo',
    imageUrl: '/assets/aistudio/image_f68f1a75.png',
    label: 'Apartamento triplo',
    defaultCaption: 'Estrutura completa de hospedagem para grupos e equipes participantes de eventos.',
    alt: 'Apartamento amplo com três camas para hospedagem de equipes e convidados',
  },
];

export const HOTEL_PHOTO_ASSETS: HotelAssetOption[] = [
  ...HOTEL_GALLERY_ITEMS,
  {
    id: 'sala-u',
    imageUrl: '/assets/aistudio/image_6b770c8f.png',
    label: 'Sala de eventos preparada',
    defaultCaption: 'Cada detalhe da sala preparado com cuidado para receber encontros corporativos e reuniões.',
    alt: 'Sala de eventos do Blue Tree Towers Caxias do Sul organizada para reunião corporativa',
  },
  {
    id: 'gastronomia-chef',
    imageUrl: '/assets/aistudio/image_c0af5c09.png',
    label: 'Bastidores da gastronomia',
    defaultCaption: 'Bastidores da nossa cozinha em ação para entregar uma experiência gastronômica memorável.',
    alt: 'Chef do Blue Tree Towers Caxias do Sul preparando prato flambado na cozinha do hotel',
  },
];

export const DEFAULT_SOCIAL_POSTS = [
  HOTEL_GALLERY_ITEMS[1],
  HOTEL_GALLERY_ITEMS[3],
  HOTEL_GALLERY_ITEMS[4],
].map((item, idx) => ({
  id: `default-${item.id}`,
  imageUrl: item.imageUrl,
  caption: item.defaultCaption,
  postUrl: 'https://www.instagram.com/eventostainnara/',
  displayOrder: idx,
  createdAtMs: 0,
  updatedAtMs: 0,
}));
