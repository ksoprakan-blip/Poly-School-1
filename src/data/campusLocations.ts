export type CampusZone = 'front' | 'center' | 'left' | 'right';

export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  mapNumber?: string;
  zone: CampusZone;
  zoneLabel: string;
  accentColor: string;
  description: string;
  position: [number, number, number];
  labelHeight: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const ZONE_META: Record<
  CampusZone,
  { label: string; badgeColor: string; description: string }
> = {
  front: {
    label: 'ด้านหน้า (ทิศตะวันตก)',
    badgeColor: '#0284c7',
    description: 'ถนนเพชรเกษม ป้ายวิทยาลัย และซุ้มประตูทางเข้าหลัก',
  },
  center: {
    label: 'โซนกลาง',
    badgeColor: '#0d9488',
    description: 'ลานกิจกรรม เสาธง สนามกีฬา โรงอาหาร และอาคารช่างกลาง',
  },
  left: {
    label: 'โซนซ้าย',
    badgeColor: '#d97706',
    description: 'บ้านพักครู โรงจอดรถนักศึกษา ห้องปกครอง และสวนนั่งเล่น',
  },
  right: {
    label: 'โซนขวา',
    badgeColor: '#e11d48',
    description: 'แผนกช่างยนต์ อาคารเรียนหลัก 5 ชั้น และสิ่งอำนวยความสะดวก',
  },
};

export const OVERVIEW_CAMERA = {
  position: [-22, 38, 56] as [number, number, number],
  target: [-1, 1.5, -8] as [number, number, number],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  // ด้านหน้า (ทิศตะวันตก)
  {
    id: 'phetkasem-road',
    name: 'ถนนใหญ่ (ถนนเพชรเกษม)',
    shortName: 'ถนนใหญ่',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศตะวันตก)',
    accentColor: '#475569',
    description:
      'ถนนเพชรเกษมบริเวณด้านหน้าวิทยาลัย ทิศตะวันตก พร้อมแนวต้นไม้ริมทางและเสาไฟถนนที่สว่างไสวในยามค่ำคืน',
    position: [0, 0, 29],
    labelHeight: 4.0,
    cameraPosition: [-12, 16, 49],
    cameraTarget: [0, 0.5, 27],
  },
  {
    id: 'school-sign',
    name: 'ป้ายชื่อโรงเรียน',
    shortName: 'ป้ายชื่อโรงเรียน',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศตะวันตก)',
    accentColor: '#0284c7',
    description:
      'ป้ายชื่อ “วิทยาลัยเทคโนโลยีดรุณาโปลีเทคนิค” ประดับสวนหย่อมด้านหน้า ประชาสัมพันธ์ต้อนรับผู้มาเยือน',
    position: [-7.5, 0, 22.8],
    labelHeight: 5.0,
    cameraPosition: [-8.5, 6.5, 34],
    cameraTarget: [-7.5, 2.0, 22.8],
  },
  {
    id: 'main-gate',
    name: 'ประตูทางเข้า',
    shortName: 'ประตูทางเข้า',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศตะวันตก)',
    accentColor: '#2563eb',
    description:
      'ซุ้มประตูทางเข้าหลักของวิทยาลัย พร้อมป้อมรักษาความปลอดภัยและไม้กั้นทางเข้า-ออกสู่ถนนสายกลาง',
    position: [1.5, 0, 22.0],
    labelHeight: 6.8,
    cameraPosition: [3.5, 8.5, 36],
    cameraTarget: [1.5, 2.5, 22.0],
  },

  // โซนกลาง
  {
    id: 'basketball-court',
    name: 'สนามบาส',
    shortName: 'สนามบาส',
    mapNumber: '2',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#ea580c',
    description:
      'สนามบาสเกตบอลกลางแจ้งสีส้ม-แดงสดใส พร้อมแป้นบาสมาตรฐาน เส้นสนามชัดเจน และที่นั่งพักริมสนาม',
    position: [-6.6, 0, 12.6],
    labelHeight: 4.5,
    cameraPosition: [-10.5, 13, 26],
    cameraTarget: [-6.6, 0.8, 12.6],
  },
  {
    id: 'teacher-carport',
    name: 'โรงจอดรถครู',
    shortName: 'โรงจอดรถครู',
    mapNumber: '3',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#334155',
    description:
      'โรงจอดรถยนต์มีหลังคากันแดดสำหรับอาจารย์และบุคลากร ตั้งอยู่ด้านข้างสนามบาสเกตบอล',
    position: [-14.8, 0, 12.6],
    labelHeight: 4.8,
    cameraPosition: [-23, 10, 22],
    cameraTarget: [-14.8, 1.5, 12.6],
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติ',
    shortName: 'เสาธงชาติ',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#dc2626',
    description:
      'ลานเสาธงชาติบริเวณด้านหน้าโดมพละ จุดรวมแถวเคารพธงชาติและจัดกิจกรรมหน้าเสาธงยามเช้า',
    position: [-3.2, 0, 0.2],
    labelHeight: 11.2,
    cameraPosition: [5.5, 10, 13],
    cameraTarget: [-3.2, 4.5, 0.2],
  },
  {
    id: 'sports-dome',
    name: 'โดมพละ',
    shortName: 'โดมพละ',
    mapNumber: '5',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#0d9488',
    description:
      'โดมกีฬาและลานกิจกรรมอเนกประสงค์หลังคาโค้งโปร่ง รองรับการเรียนพลศึกษา กีฬาในร่ม และงานพิธีต่าง ๆ',
    position: [-3.2, 0, -9.8],
    labelHeight: 9.8,
    cameraPosition: [-11, 14, 6],
    cameraTarget: [-3.2, 3.0, -9.8],
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร',
    shortName: 'โรงอาหาร',
    mapNumber: '5',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#f59e0b',
    description:
      'ศูนย์อาหารของวิทยาลัย ตั้งอยู่บริเวณด้านหน้าแผนกช่างไฟ บริการอาหารและเครื่องดื่มพร้อมโต๊ะนั่งเป็นระเบียบ',
    position: [-4.8, 0, -22.8],
    labelHeight: 5.8,
    cameraPosition: [-15, 12, -11],
    cameraTarget: [-4.8, 1.8, -22.8],
  },
  {
    id: 'electrical-dept',
    name: 'แผนกช่างไฟ',
    shortName: 'แผนกช่างไฟ',
    mapNumber: '7',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#ea580c',
    description:
      'อาคารปฏิบัติการแผนกวิชาช่างไฟฟ้ากำลัง สูง 3 ชั้น ด้านหลังโรงอาหาร ครบครันด้วยห้องปฏิบัติการวงจรไฟฟ้า',
    position: [-4.8, 0, -33.2],
    labelHeight: 12.2,
    cameraPosition: [-14, 16, -16],
    cameraTarget: [-4.8, 4.5, -33.2],
  },
  {
    id: 'construction-dept',
    name: 'แผนกช่างก่อสร้าง',
    shortName: 'แผนกช่างก่อสร้าง',
    mapNumber: '6',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#22c55e',
    description:
      'อาคารเรียนและโรงฝึกงานแผนกวิชาช่างก่อสร้าง-โยธา ตั้งอยู่แนวเดียวกับแผนกช่างไฟ หน้าสนามฟุตบอล',
    position: [8.8, 0, -33.2],
    labelHeight: 9.2,
    cameraPosition: [18, 14, -17],
    cameraTarget: [8.8, 3.0, -33.2],
  },
  {
    id: 'football-field',
    name: 'สนามฟุตบอล',
    shortName: 'สนามฟุตบอล',
    mapNumber: '8',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#16a34a',
    description:
      'สนามฟุตบอลหญ้าเขียวขจีขนาดมาตรฐานด้านหลังวิทยาลัย ล้อมรอบด้วยแนวต้นไม้และเสาไฟสปอร์ตไลท์สำหรับเล่นกีฬาช่วงเย็น',
    position: [8.2, 0, -48.0],
    labelHeight: 6.5,
    cameraPosition: [25, 21, -26],
    cameraTarget: [8.2, 0.8, -48.0],
  },

  // โซนซ้าย
  {
    id: 'teacher-houses',
    name: 'บ้านพักครู',
    shortName: 'บ้านพักครู',
    mapNumber: '11',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#b45309',
    description:
      'อาคารบ้านพักสำหรับคณาจารย์ 2 ชั้น หลังคาทรงจั่วสีน้ำตาลอบอุ่น บรรยากาศร่มรื่นด้วยสวนไม้ประดับ',
    position: [-22.8, 0, 12.2],
    labelHeight: 7.4,
    cameraPosition: [-33, 13, 25],
    cameraTarget: [-22.8, 2.8, 12.2],
  },
  {
    id: 'teacher-house-carport',
    name: 'โรงจอดรถครู (หน้าบ้านพักครู)',
    shortName: 'โรงจอดรถบ้านพักครู',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#475569',
    description:
      'โรงจอดรถยนต์มีหลังคาสำหรับคณาจารย์ ตั้งอยู่ฝั่งตรงข้ามหน้าบ้านพักครู ข้างห้องปกครอง เชื่อมต่อถนนและทางม้าลายข้ามสะดวก',
    position: [-22.8, 0, -0.1],
    labelHeight: 4.5,
    cameraPosition: [-30, 11, 12],
    cameraTarget: [-22.8, 1.5, -0.1],
  },
  {
    id: 'student-parking',
    name: 'โรงจอดรถนักเรียน',
    shortName: 'โรงจอดรถนักเรียน',
    mapNumber: '10',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#dc2626',
    description:
      'โรงจอดรถจักรยานยนต์ขนาดใหญ่สำหรับนักศึกษา มีหลังคาคลุมเป็นสัดส่วน ตั้งอยู่ข้าง ๆ บ้านพักครูบริเวณโซนซ้าย',
    position: [-33.8, 0, 12.2],
    labelHeight: 5.8,
    cameraPosition: [-44, 13, 25],
    cameraTarget: [-33.8, 2.0, 12.2],
  },
  {
    id: 'discipline-office',
    name: 'ห้องปกครอง',
    shortName: 'ห้องปกครอง',
    mapNumber: '9',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#1d4ed8',
    description:
      'ห้องกิจการนักเรียนนักศึกษา / ห้องปกครอง และจุดสแกนบัตรประจำตัวนักศึกษา ตั้งอยู่ใต้ร่มไม้ใหญ่',
    position: [-14.0, 0, -1.5],
    labelHeight: 6.4,
    cameraPosition: [-22, 10, 9],
    cameraTarget: [-14.0, 2.0, -1.5],
  },
  {
    id: 'sitting-garden',
    name: 'สวนนั่งเล่น',
    shortName: 'สวนนั่งเล่น',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#10b981',
    description:
      'สวนพักผ่อนและศาลาไม้ระแนงใต้ร่มไม้ข้างโดมพละ ติดกับห้องปกครอง สำหรับนักศึกษานั่งเล่นและพักผ่อน',
    position: [-14.3, 0, -9.8],
    labelHeight: 4.8,
    cameraPosition: [-23, 11, 2],
    cameraTarget: [-14.3, 1.4, -9.8],
  },

  // โซนขวา
  {
    id: 'automotive-dept',
    name: 'แผนกช่างยนต์',
    shortName: 'แผนกช่างยนต์',
    mapNumber: '1',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    accentColor: '#dc2626',
    description:
      'โรงฝึกปฏิบัติการแผนกวิชาช่างยนต์ ประกอบด้วยอาคารคู่ขนานและช่องซ่อมบำรุงเครื่องยนต์บริเวณด้านหน้าขวา',
    position: [11.8, 0, 12.6],
    labelHeight: 7.0,
    cameraPosition: [23, 14, 26],
    cameraTarget: [11.8, 2.5, 12.6],
  },
  {
    id: 'main-5story-building',
    name: 'อาคารเรียนหลัก 5 ชั้น',
    shortName: 'อาคารเรียนหลัก 5 ชั้น',
    mapNumber: '4',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    accentColor: '#e11d48',
    description:
      'อาคารยวงบอสโก อาคารเรียนหลักสูง 5 ชั้น และแผนกอิเล็กทรอนิกส์ ขยายตัวยาวตลอดแนวขนานโดมพละไปเสมอกับโรงอาหาร',
    position: [12.2, 0, -13.2],
    labelHeight: 17.8,
    cameraPosition: [-6, 23, 5],
    cameraTarget: [12.2, 6.8, -13.2],
  },
  {
    id: 'teacher-moto-parking',
    name: 'ที่จอดรถมอเตอร์ไซค์ครู',
    shortName: 'ที่จอดรถมอเตอร์ไซค์ครู',
    mapNumber: '12',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    accentColor: '#475569',
    description:
      'ลานจอดรถจักรยานยนต์แบบมีหลังคาสำหรับอาจารย์ ตั้งอยู่ข้างห้องน้ำครูนักเรียน ด้านหลังอาคารเรียนหลัก 5 ชั้น',
    position: [19.2, 0, -7.8],
    labelHeight: 4.5,
    cameraPosition: [30, 11, 2],
    cameraTarget: [19.2, 1.4, -7.8],
  },
  {
    id: 'restrooms',
    name: 'ห้องน้ำครูนักเรียน',
    shortName: 'ห้องน้ำครูนักเรียน',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    accentColor: '#059669',
    description:
      'อาคารห้องน้ำสะอาดแยกสัดส่วนสำหรับอาจารย์และนักศึกษา ตั้งอยู่ด้านหลังอาคารเรียนหลัก 5 ชั้น ข้างที่จอดรถมอเตอร์ไซค์ครู',
    position: [19.6, 0, -20.2],
    labelHeight: 5.0,
    cameraPosition: [31, 11, -10],
    cameraTarget: [19.6, 1.6, -20.2],
  },
];
