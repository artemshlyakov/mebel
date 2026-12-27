// The showroom catalogue is illustrative. Replace this module with the client's actual catalogue.
export const BRAND = { name:'ФАБРИКА', subtitle:'МЕБЕЛЬНАЯ ФАБРИКА · ВЛАДИМИР', city:'Владимир', demo:true, contact:{phone:'',email:'',telegram:'',avito:''} };
export const groups = [
{id:'custom',name:'Мебель на заказ',icon:'bag',pic:7,columns:[
  [['Мебель на заказ','custom'],['Шкафы на заказ','custom-wardrobes','Шкафы-купе на заказ','Распашные шкафы на заказ','Встроенные шкафы на заказ','Угловые шкафы на заказ','Шкафы в прихожую на заказ','Шкафы на балкон на заказ'],['Встраиваемая мебель на заказ','custom-built-in'],['Кухни на заказ','custom-kitchens'],['Прихожие на заказ','custom-entry']],
  [['Спальни','custom-bedroom'],['Гостиные','custom-living'],['Детская мебель','custom-kids'],['Столы','custom-tables'],['Стеллажи','custom-shelves'],['Стенки','custom-walls'],['Тумбы','custom-cabinets'],['Комоды','custom-dressers'],['Обувницы','custom-shoes']]
]},
{id:'wardrobes',name:'Все шкафы',title:'Шкафы',icon:'wardrobe',pic:0,columns:[
  [['Шкафы-купе','sliding','Двухдверные шкафы-купе','Трёхдверные шкафы-купе','Четырёхдверные шкафы-купе','Угловые шкафы-купе','Встроенные шкафы-купе','Шкафы-купе с зеркалом','Белые шкафы-купе','Недорогие шкафы-купе','Прямые шкафы-купе','Узкие шкафы-купе','Шкафы-купе в коридор','Шкафы-купе в стиле лофт'],['Распашные шкафы','hinged','Одностворчатые шкафы','Двухстворчатые шкафы','Трёхстворчатые шкафы','Четырёхстворчатые шкафы','Шкафы с антресолью','Шкафы с зеркалом','Шкафы с выдвижными ящиками','Белые распашные шкафы'],['Витрины','display','Витрины со стеклом','Книжные витрины']],
  [['Угловые шкафы','corner','Угловые распашные шкафы','Угловые шкафы-купе'],['Шкафы в прихожую','entry-wardrobes','С зеркалом','С ящиками','Узкие шкафы'],['Буфеты','buffets','Буфеты для кухни','Буфеты для гостиной'],['Шкафы-пеналы','tall','Бельевые шкафы','Книжные шкафы'],['Встроенные шкафы','built-in'],['Шкафы-гармошки','folding'],['Платяные шкафы','clothes-wardrobes'],['Библиотеки','libraries'],['Навесные шкафы','hanging-wardrobes'],['Шкафы-кровати','wall-beds'],['Двери-купе','partitions']]
]},
{id:'kitchens',name:'Кухни',icon:'kitchen',pic:1,columns:[
 [['Кухонные гарнитуры','kitchen-sets','Прямые кухни','Угловые кухни','П-образные кухни','Кухни с островом','Белые кухни','Маленькие кухни','Недорогие кухни','Кухни в классическом стиле','Кухни эконом'],['Модульные кухни','modular-kitchens','Встроенные кухни','Кухни в современном стиле'],['Кухни на заказ','custom-kitchens']],
 [['Кухонные шкафы','kitchen-cabinets','Пеналы для кухни','Навесные шкафы','Напольные шкафы'],['Кухонные столы','dining-tables'],['Кухонные буфеты','buffets'],['Комоды на кухню','kitchen-dressers'],['Стеллажи для кухни','kitchen-shelves']]
]},
{id:'tables',name:'Столы',icon:'table',pic:8,columns:[
 [['Письменные столы','desks','Компьютерные столы','Столы для школьников','Угловые столы','Рабочие столы','Столы на металлокаркасе','Столы с ящиками','Столы в стиле лофт'],['Обеденные столы','dining-tables','Раскладные столы','Круглые столы','Прямоугольные столы']],
 [['Журнальные столики','coffee-tables','Придиванные столики'],['Туалетные столики','vanity-tables'],['Консоли','consoles'],['Подвесные столы','hanging-tables'],['Столы на заказ','custom-tables']]
]},
{id:'beds',name:'Кровати',icon:'bed',pic:4,columns:[
 [['Двуспальные кровати','double-beds','160 × 200','180 × 200','Белые кровати','Большие кровати','Высокие кровати','Кровати в стиле лофт'],['Односпальные кровати','single-beds','90 × 200','120 × 200'],['Полуторные кровати','small-beds']],
 [['Кровати с подъёмным механизмом','lift-beds'],['Кровати с ящиками','drawer-beds'],['Детские кровати','kids-beds'],['Шкафы-кровати','wall-beds']]
]},
{id:'cabinets',name:'Комоды и тумбы',icon:'dresser',pic:11,columns:[
 [['Комоды','dressers','Комоды с ящиками','Комоды с дверцами','Высокие комоды','Низкие комоды','Белые комоды','Комоды глянец','Комоды лофт','Недорогие комоды','Узкие комоды','Комоды под телевизор'],['Тумбы под телевизор','tv-cabinets','Подвесные тумбы','Напольные тумбы','Длинные тумбы','Белые тумбы','Недорогие тумбы','Современные тумбы','Тумбы лофт','Тумбы с ящиками']],
 [['Прикроватные тумбы','nightstands'],['Обувницы','shoes'],['Тумбы в прихожую','entry-cabinets'],['Тумбы для ванной','bath-cabinets'],['Буфеты','buffets']]
]},
{id:'bath',name:'Мебель для ванной',icon:'bath',pic:9,columns:[
 [['Шкафы для ванной','bath-wardrobes','Шкафы над инсталляцией','Шкафы над стиральной машиной','Пеналы для ванной','Навесные шкафы','Распашные шкафы в ванную','Витрины в ванную'],['Тумбы под раковину','bath-cabinets','Подвесные тумбы','Напольные тумбы']],
 [['Комплекты для ванной','bath-sets'],['Постирочные','laundry'],['Зеркала','mirrors'],['Стеллажи для ванной','bath-shelves']]
]},
{id:'entry',name:'Прихожие',icon:'entry',pic:3,columns:[
 [['Модульные прихожие','entry-sets','Угловые прихожие','Прихожие для узкого коридора','Маленькие прихожие','Недорогие прихожие','Прихожие в современном стиле','Прихожие в стиле лофт','Узкие прихожие'],['Шкафы в прихожую','entry-wardrobes','Прихожие-купе','Распашные шкафы','Шкафы-купе в прихожую']],
 [['Обувницы','shoes'],['Вешалки','hangers'],['Банкетки','benches'],['Зеркала','mirrors'],['Тумбы и комоды','entry-cabinets','Тумбы в прихожую','Комоды в прихожую']]
]},
{id:'walls',name:'Стенки',icon:'wall',pic:5,columns:[
 [['Модульные стенки','modular-walls','Стенки-горки','Стенки под телевизор','Мини-стенки','Современные стенки'],['Гостиные','living','Модульная мебель для гостиной']],
 [['Витрины','display'],['Тумбы под ТВ','tv-cabinets'],['Детские стенки','kids-walls']]
]},
{id:'closets',name:'Гардеробные системы',title:'Гардеробные',icon:'closet',pic:2,columns:[
 [['Гардеробные шкафы','closet-cabinets','Встроенные гардеробные','Угловые гардеробные'],['Открытые системы','open-closets','Гардеробные системы хранения']],
 [['Модульные гардеробные','modular-closets','Гардеробные в стиле лофт'],['Гладильные доски','ironing'],['Двери и перегородки','partitions'],['Гардеробные на заказ','custom-wardrobes']]
]},
{id:'shelves',name:'Стеллажи и полки',icon:'shelf',pic:10,columns:[
 [['Книжные стеллажи','bookshelves','Стеллажи для кабинета','Стеллажи для гостиной'],['Стеллажи для хранения','storage-shelves','Стеллажи с ящиками','Стеллажи для зонирования','Белые стеллажи','Узкие стеллажи','Стеллажи в стиле лофт','Стеллажи с полками']],
 [['Настенные полки','wall-shelves'],['Детские стеллажи','kids-shelves','Стеллажи для игрушек'],['Стеллажи для кухни','kitchen-shelves'],['Стеллажи для ванной','bath-shelves']]
]},
{id:'kids',name:'Детская мебель',icon:'kids',pic:6,columns:[
 [['Детские кровати','kids-beds','Односпальные детские кровати','Кровати с ящиками'],['Рабочие зоны','kids-desks','Письменные столы','Компьютерные столы']],
 [['Шкафы для детской','kids-wardrobes','Распашные шкафы в детскую','Шкафы-купе в детскую','Узкие шкафы в детскую','Шкафы с открытыми полками'],['Детские стеллажи','kids-shelves','Стеллажи для игрушек'],['Детские стенки','kids-walls'],['Детские комоды','kids-dressers'],['Мебель для детской на заказ','custom-kids']]
]},
{id:'bedroom',name:'Спальни',icon:'bed',pic:4,columns:[
 [['Спальные гарнитуры','bedroom-sets','Современные спальни','Светлые спальни'],['Кровати','beds'],['Шкафы для спальни','bedroom-wardrobes']],
 [['Прикроватные тумбы','nightstands'],['Туалетные столики','vanity-tables'],['Комоды для спальни','dressers']]
]},
{id:'living',name:'Гостиные',icon:'wall',pic:5,columns:[
 [['Модульные гостиные','living-sets'],['Стенки','walls'],['ТВ-зоны','tv-cabinets']],
 [['Витрины','display'],['Журнальные столики','coffee-tables'],['Консоли','consoles'],['Стеллажи','shelves']]
]},
{id:'clearance',name:'Ликвидация со склада',icon:'tag',pic:12,columns:[]},
{id:'sale',name:'Акции %',icon:'tag',pic:0,columns:[]},
{id:'collections',name:'Коллекции',icon:'grid',pic:13,columns:[
 [['Светлые интерьеры','light-collection'],['Природные оттенки','natural-collection'],['Современная мебель','modern-collection']],
 [['Тёмные акценты','dark-collection'],['Мебель в эмали','enamel-collection'],['Хранение и порядок','storage-collection']]
]}
];

export const categoryMap = new Map(groups.map(g=>[g.id,{...g,parent:null}]));
for(const g of groups) for(const col of g.columns) for(const [name,id,...sub] of col) {
  if(!categoryMap.has(id)) categoryMap.set(id,{id,name,parent:g.id,icon:g.icon,pic:g.pic,children:[]});
  for(const [i,title] of sub.entries()) {
    const child=id+'-'+(i+1);
    if(!categoryMap.has(child)) categoryMap.set(child,{id:child,name:title,parent:id,icon:g.icon,pic:g.pic});
    const p=categoryMap.get(id);
    if(!p.children) p.children=[];
    if(!p.children.includes(child))p.children.push(child);
  }
}
export const groupById = id => groups.find(g=>g.id===id);
export const childrenOf = id => groupById(id) ? [...new Set(groupById(id).columns.flat().map(x=>x[1]).filter(x=>x!==id))].map(x=>categoryMap.get(x)).filter(Boolean) : (categoryMap.get(id)?.children||[]).map(x=>categoryMap.get(x));
export const ancestors = id => {const arr=[];const seen=new Set();while(id&&!seen.has(id)){seen.add(id);const c=categoryMap.get(id);if(!c)break;arr.unshift(c);id=c.parent;}return arr;};
export const colors = [{id:'white',label:'Белый',hex:'#eeeae1'},{id:'oak',label:'Дуб натуральный',hex:'#bb9064'},{id:'beige',label:'Песочный',hex:'#c7b9a2'},{id:'graphite',label:'Графит',hex:'#454846'},{id:'green',label:'Оливковый',hex:'#7a8160'},{id:'walnut',label:'Орех',hex:'#78533e'}];
const make = (id,name,type,group,sub,pic,price,old,w,h,d,material,color,flags=[],extra={}) => ({
 id,name,type,group,categories:[...new Set([group,...sub])],pic:String(pic)+'.webp',gallery:[String(pic)+'.webp'],price,old,w,h,d,
 material,color,flags,doors:group==='wardrobes'?3:0,collection:color==='graphite'?'dark-collection':color==='white'||color==='beige'?'light-collection':'natural-collection',...extra
});
export const products = [
make('liniya','Линия','Распашной шкаф','wardrobes',['hinged','hinged-3','entry-wardrobes','bedroom-wardrobes','built-in','kids-wardrobes'],0,32650,39820,120,190,40,'ЛДСП','beige',['hit','sale'],{gallery:['0.webp','demo-open.webp','demo-graphite.webp'],doors:3,configurable:true}),
make('forma','Форма','Шкаф-купе','wardrobes',['sliding','sliding-1','sliding-5','sliding-6','built-in','bedroom-wardrobes'],12,46200,57900,180,220,60,'ЛДСП','oak',['hit','sale'],{doors:2,configurable:true}),
make('line-dark','Линия Графит','Распашной шкаф','wardrobes',['hinged','hinged-3','entry-wardrobes','bedroom-wardrobes'], 'demo-graphite',38900,0,150,210,55,'МДФ','graphite',['new'],{pic:'demo-graphite.webp',gallery:['demo-graphite.webp','demo-open.webp','0.webp'],doors:3,configurable:true}),
make('loft-closet','Модуль','Гардеробная система','closets',['modular-closets','open-closets','closet-cabinets','storage-collection'],2,89900,105000,240,240,60,'ЛДСП','walnut',['hit','sale'],{configurable:true}),
make('kitchen-balance','Баланс','Кухонный гарнитур','kitchens',['kitchen-sets','kitchen-sets-1','modular-kitchens','kitchen-cabinets','custom-kitchens'],1,135000,0,300,240,60,'МДФ','oak',['new'],{configurable:true}),
make('kitchen-island','Баланс Остров','Кухня с островом','kitchens',['kitchen-sets','kitchen-sets-4','modular-kitchens'],1,189000,0,360,240,60,'МДФ','walnut',['new'],{configurable:true}),
make('entry-nord','Норд','Мебель для прихожей','entry',['entry-sets','entry-sets-2','hangers','shoes','benches','mirrors'],3,45900,0,170,210,45,'МДФ','oak',['hit'],{configurable:true}),
make('bed-harmony','Гармония','Кровать двуспальная','beds',['double-beds','double-beds-1','bedroom','bedroom-sets'],4,54900,62000,166,110,210,'МДФ','walnut',['hit','sale']),
make('living-line','Линия ТВ','Модульная стенка','walls',['modular-walls','modular-walls-3','living','living-sets','tv-cabinets'],5,69800,0,260,180,40,'ЛДСП','oak',['hit'],{configurable:true}),
make('kids-soft','Сканди','Детская мебель','kids',['kids-beds','kids-desks','kids-shelves','kids-wardrobes','kids-walls'],6,78900,0,240,200,60,'ЛДСП','green',['new'],{configurable:true}),
make('desk-flat','Контур','Письменный стол','tables',['desks','desks-1','desks-2','kids-desks'],8,16400,18900,120,76,55,'ЛДСП','oak',['hit','sale']),
make('bath-coast','Берег','Тумба под раковину','bath',['bath-cabinets','bath-cabinets-1','bath-sets','cabinets','mirrors'],9,32900,0,100,50,45,'МДФ','oak',['new']),
make('shelf-arc','Арка','Книжный стеллаж','shelves',['bookshelves','bookshelves-1','bookshelves-2','storage-shelves','living'],10,24800,0,140,200,32,'ЛДСП','walnut',['hit']),
make('dresser-aura','Аура','Комод','cabinets',['dressers','dressers-1','entry-cabinets','bedroom','kids-dressers'],11,28900,34900,120,85,45,'МДФ','walnut',['new','sale']),
make('table-wave','Волна','Журнальный столик','tables',['coffee-tables','coffee-tables-1','living'],13,17900,0,90,42,90,'МДФ','oak',['new']),
make('dining-wood','Семейный','Обеденный стол','tables',['dining-tables','dining-tables-3','kitchens'],14,37900,44500,160,76,90,'Шпон','oak',['hit','sale']),
make('balcony-line','Линия Балкон','Встроенный шкаф','wardrobes',['built-in','custom-built-in','custom-wardrobes'],15,32900,0,100,210,45,'ЛДСП','oak',['new'],{doors:2,configurable:true}),
make('closet-open','Линия Открытая','Шкаф с открытыми секциями','wardrobes',['hinged','entry-wardrobes','storage-collection'], 'demo-open',34800,39900,160,210,50,'ЛДСП','beige',['sale'],{pic:'demo-open.webp',gallery:['demo-open.webp','0.webp','demo-graphite.webp'],doors:2,configurable:true}),
];

export const heroSlides = [
{pic:'hero.webp',eyebrow:'Мебельная фабрика · Владимир',title:'МЕБЕЛЬ ДЛЯ\nВАШЕГО ДОМА',subtitle:'Продуманные решения для каждой комнаты. Выбирайте готовую модель или создавайте свою.',cta:'В каталог',category:'all',tone:'#31261d'},
{pic:'0.webp',eyebrow:'Коллекции для дома',title:'ШКАФЫ, КОТОРЫЕ\nВПИСЫВАЮТСЯ',subtitle:'Распашные, купе и встраиваемые модели по вашим размерам.',cta:'Выбрать шкаф',category:'wardrobes',tone:'#514032'},
{pic:'1.webp',eyebrow:'Индивидуальные решения',title:'КУХНЯ,\nСОЗДАННАЯ ДЛЯ ВАС',subtitle:'Выберите стиль, материалы и планировку.',cta:'Посмотреть кухни',category:'kitchens',tone:'#47382b'},
{pic:'2.webp',eyebrow:'Продуманное хранение',title:'МЕСТО ДЛЯ\nКАЖДОЙ ВЕЩИ',subtitle:'Гардеробные системы с удобным наполнением.',cta:'К гардеробным',category:'closets',tone:'#34271c'},
{pic:'4.webp',eyebrow:'Время для себя',title:'УЮТНАЯ\nСПАЛЬНЯ',subtitle:'Кровати, шкафы и тумбы в едином стиле.',cta:'Выбрать мебель',category:'bedroom',tone:'#4a362c'}
];
export const stories = [
{title:'ЧТОБЫ НАВЕСТИ ПОРЯДОК',sub:'Шкафы и гардеробные',pic:2,category:'closets'},
{title:'ДОБАВЬТЕ ТЕПЛА В ИНТЕРЬЕР',sub:'Натуральные оттенки',pic:14,category:'natural-collection'},
{title:'ЖИВИТЕ КРАСИВО',sub:'Мебель для гостиной',pic:5,category:'living'},
{title:'ВАША ИДЕАЛЬНАЯ КУХНЯ',sub:'Гарнитуры по размерам',pic:1,category:'kitchens'},
{title:'УЮТ В ДЕТАЛЯХ',sub:'Мебель для спальни',pic:4,category:'bedroom'},
{title:'ВЫБИРАЙТЕ СВОЙ СТИЛЬ',sub:'Коллекции мебели',pic:0,category:'collections'}
];
export const pages = {
about:{title:'О фабрике',intro:'Мебель для жизни во Владимире',body:'На сайте представлена концепция каталога мебельной фабрики. Сведения о производстве, оборудовании, материалах и порядке работы будут добавлены после согласования с компанией.',pic:7},
delivery:{title:'Доставка и сборка',intro:'Условия доставки',body:'Стоимость, сроки, зона доставки и сборка зависят от выбранного изделия и адреса. Окончательные условия уточняются у продавца на площадке размещения товара.',pic:3},
showroom:{title:'Шоурумы',intro:'Посмотрите мебель вживую',body:'Адреса, часы работы и возможность посещения фабрики будут опубликованы после подтверждения заказчиком.',pic:5},
blog:{title:'Блог',intro:'Идеи для вашего интерьера',body:'Подборки мебели, советы о материалах, уходе и организации хранения.',pic:7},
contacts:{title:'Контакты',intro:'Связаться с фабрикой',body:'Телефон, электронная почта и официальные страницы продаж будут добавлены после согласования. Пока можно подготовить свою подборку моделей и сохранить её на устройстве.',pic:0},
design:{title:'Дизайнерам',intro:'Мебель под ваш проект',body:'Подбирайте модели, размеры и варианты отделки. Для проекта можно сохранить предварительную комплектацию без отправки персональных данных.',pic:7},
payment:{title:'Оплата',intro:'Покупка на торговой площадке',body:'На этом сайте нет оплаты и оформления заказа. Оплата производится через официальную карточку товара на выбранной площадке после её подключения.',pic:1},
warranty:{title:'Гарантии',intro:'Условия гарантии',body:'Условия гарантии, возврата и обслуживания будут опубликованы на основании документов продавца. Демонстрационные товары не являются публичной офертой.',pic:0},
privacy:{title:'Конфиденциальность',intro:'Как работает демонстрационная версия',body:'Сайт не принимает заявки, не регистрирует пользователей, не принимает платежи и не отправляет сведения на сервер. Избранное, корзина и настройки хранятся локально в браузере. При переходе на внешнюю площадку действуют её условия.',pic:7},
reviews:{title:'Отзывы',intro:'Отзывы о мебели',body:'Раздел будет наполнен подтверждёнными отзывами клиентов после запуска. Искусственных отзывов и рейтингов в демонстрационной версии нет.',pic:5},
materials:{title:'Материалы и отделки',intro:'Выберите свой материал',body:'В демонстрации есть варианты ЛДСП, МДФ, шпона и оттенков. Реальные декоры, точные материалы и образцы предоставит фабрика.',pic:7}
};
export const customTypes = [
{name:'Шкафы',img:0,category:'custom-wardrobes'}, {name:'Гардеробные',img:2,category:'custom-wardrobes'}, {name:'Прихожие',img:3,category:'custom-entry'}, {name:'Кухни',img:1,category:'custom-kitchens'}, {name:'Гостиные',img:5,category:'custom-living'}
];
