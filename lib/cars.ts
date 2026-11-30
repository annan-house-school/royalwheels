export type Car = {id:string;name:string;brand:string;price:number;rate:number;image:string;colour:string;status:string;note:string;deposit?:number;priceRevision?:string};
export const cars:Car[] = [
{id:'bugatti',name:'Bugatti Chiron',brand:'Bugatti',price:3999995,rate:628.96,image:'/cars/1.jpg',colour:'Blue',status:'Available',priceRevision:'2026-11-09',note:'A bold shape. A rare drive.'},
{id:'lamborghini',name:'Lamborghini Aventador',brand:'Lamborghini',price:389999,rate:122.92,image:'/cars/2.jpg',colour:'Yellow',status:'Available',priceRevision:'2026-11-09',note:'Sharp lines. Pure drama.'},
{id:'ferrari',name:'Ferrari SF90',brand:'Ferrari',price:480217,rate:124.79,image:'/cars/3.jpg',colour:'Red',status:'Available',priceRevision:'2026-11-09',note:'A striking Italian sports car.'},
{id:'mclaren',name:'McLaren 720S',brand:'McLaren',price:245353,rate:57.29,image:'/cars/4.jpg',colour:'Orange',status:'Available',priceRevision:'2026-11-09',note:'Made for a special day.'},
{id:'porsche',name:'Porsche 911',brand:'Porsche',price:135500,rate:27.04,image:'/cars/5.jpg',colour:'White',status:'Available',priceRevision:'2026-11-09',note:'A classic shape with a bold spirit.'},
{id:'corvette',name:'Chevrolet Corvette',brand:'Chevrolet',price:71300,rate:21.88,image:'/cars/6.jpg',colour:'Red',status:'Available',priceRevision:'2026-11-09',note:'A grand way to start your drive.'},
{"id": "veyron", "name": "Bugatti Veyron", "brand": "Bugatti", "price": 2999995, "rate": 1041.67, "image": "/cars/veyron.jpg", "colour": "Silver", "status": "Available", "priceRevision": "2026-11-09", "note": "A great name in sports cars."},
{"id": "divo", "name": "Bugatti Divo", "brand": "Bugatti", "price": 11999998, "rate": 1500, "image": "/cars/divo.jpg", "colour": "Grey and blue", "status": "Available", "priceRevision": "2026-11-09-divo", "note": "A rare car with a bold look."},
{"id": "huracan", "name": "Lamborghini Huracán EVO", "brand": "Lamborghini", "price": 393543, "rate": 53.13, "image": "/cars/huracan.jpg", "colour": "White", "status": "Available", "priceRevision": "2026-11-09", "note": "A bright spark in the collection."},
{"id": "revuelto", "name": "Lamborghini Revuelto", "brand": "Lamborghini", "price": 689999, "rate": 145.63, "image": "/cars/revuelto.jpg", "colour": "White", "status": "Available", "priceRevision": "2026-11-09", "note": "A new shape for a grand drive."},
{"id": "296gtb", "name": "Ferrari 296 GTB", "brand": "Ferrari", "price": 326294, "rate": 54.17, "image": "/cars/296gtb.jpg", "colour": "Red", "status": "Available", "priceRevision": "2026-11-09", "note": "A sleek car for a special trip."},
{"id": "roma", "name": "Ferrari Roma", "brand": "Ferrari", "price": 234294, "rate": 24.17, "image": "/cars/roma.jpg", "colour": "White", "status": "Available", "priceRevision": "2026-11-09", "note": "Clean lines and a calm, grand look."},
{"id": "570s", "name": "McLaren 570S", "brand": "McLaren", "price": 132239, "rate": 41.46, "image": "/cars/570s.jpg", "colour": "Orange", "status": "Available", "priceRevision": "2026-11-09", "note": "Light, bold, and full of style."},
{"id": "750s", "name": "McLaren 750S", "brand": "McLaren", "price": 446899, "rate": 62.29, "image": "/cars/750s.jpg", "colour": "Blue", "status": "Available", "priceRevision": "2026-11-09", "note": "A fresh way to make an entrance."},
{"id": "cayman", "name": "Porsche 718 Cayman", "brand": "Porsche", "price": 75400, "rate": 16.63, "image": "/cars/cayman.jpg", "colour": "Blue", "status": "Available", "priceRevision": "2026-11-09", "note": "A small sports car with a big heart."},
{"id": "gt3rs", "name": "Porsche 911 GT3 RS", "brand": "Porsche", "price": 241300, "rate": 70.63, "image": "/cars/gt3rs.jpg", "colour": "Grey", "status": "Available", "priceRevision": "2026-11-09", "note": "A bold 911 built with the track in mind."},
{"id": "z06", "name": "Chevrolet Corvette Z06", "brand": "Chevrolet", "price": 121800, "rate": 26.04, "image": "/cars/z06.jpg", "colour": "Blue", "status": "Available", "priceRevision": "2026-11-09", "note": "A sharp new take on the Corvette."},
{"id": "zr1", "name": "Chevrolet Corvette ZR1", "brand": "Chevrolet", "price": 198000, "rate": 0.0, "image": "/cars/zr1.jpg", "colour": "Yellow", "status": "Available", "priceRevision": "2026-11-09", "note": "A Corvette with a big, bold spirit."}
];

// Planned shop deposits in USD, separate from rental charges.
export function getDeposit(car:Pick<Car,'price'|'deposit'>):number {
 if(Number.isFinite(car.deposit)&&Number(car.deposit)>0)return Math.round(Number(car.deposit)*100)/100;
 const p=car.price;
 return p<100000?1000:p<250000?2500:p<500000?5000:p<1000000?10000:p<3000000?25000:p<5000000?50000:100000;
}

export function canRent(car:Pick<Car,'id'>):boolean{return car.id!=='divo';}
