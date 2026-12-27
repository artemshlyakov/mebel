// Источник демонстраций — исходный проект команды, не сторонний магазин.
import {groups, rooms, demo} from '../data.mjs';
export const config={brand:'Мебельная фабрика',name:'Владимир',city:'Владимир',phone:'',email:'',marketplace:'',demo:true};
// Категория, подкатегория и уточняющие группы. Атрибуты не образуют дубликаты карточек.
export const categories=[{id:'custom',name:'Мебель на заказ',pic:12,subs:['Шкафы на заказ','Кухни на заказ','Прихожие на заказ','Гардеробные на заказ','Встраиваемая мебель на заказ']},...groups];
export const refinements={shkafy:{'Шкафы-купе':['Двухдверные','Трёхдверные','Четырёхдверные','С зеркалом'],'Распашные шкафы':['Двухстворчатые','Трёхстворчатые','Четырёхстворчатые','С антресолью','С зеркалом','С ящиками'],'Встроенные шкафы':['Встроенные шкафы-купе','Шкафы в нишу'],'Угловые шкафы':['Угловые шкафы-купе','Угловые распашные']},kuhni:{'Кухонные гарнитуры':['Прямые','Угловые','Модульные','С островом']},krovati:{'Двуспальные кровати':['С мягким изголовьем','С подъёмным механизмом','С ящиками']}};
export const roomPics=['room-bedroom.webp','room-living.webp','room-kitchen.webp','room-entry.webp','room-kids.webp','room-bath.webp','room-office.webp','room-closet.webp','room-balcony.webp'];
// Никакой реальной цены или ссылки до получения данных владельца. За основу взяты только собственные демомодели.
export const products=demo.map((p,i)=>({...p,images:p.images.map(x=>x.replace('/img/','public/')),variants:(p.variants||[]).map(v=>({...v,image:v.image.replace('/img/','public/')})),width:Number(p.size.split('×')[0]),height:Number(p.size.split('×')[1]),depth:Number(p.size.split('×')[2]),tags:[...(p.name.includes('зеркал')?['С зеркалом']:[]),...(p.name.includes('мягким')?['С мягким изголовьем']:[]),...(p.name.includes('остров')?['С островом']:[])],marketplace:'',new:i>=4&&i<8,popular:i<4||i>=8&&i<10}));
export {rooms};
