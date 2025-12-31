import { ObjectCard } from '@/types';

export const OBJECT_CARDS: ObjectCard[] = [
  { id: 'cup', label: '컵', description: '일상의 컵', emoji: '☕' },
  { id: 'chair', label: '의자', description: '앉는 공간', emoji: '🪑' },
  { id: 'earphones', label: '이어폰', description: '소리의 통로', emoji: '🎧' },
  { id: 'busstop', label: '버스정류장', description: '기다림의 장소', emoji: '🚏' },
  { id: 'keyboard', label: '키보드', description: '입력의 도구', emoji: '⌨️' },
  { id: 'shoe', label: '신발', description: '발걸음의 시작', emoji: '👟' },
  { id: 'book', label: '책', description: '지식의 저장소', emoji: '📖' },
  { id: 'plant', label: '화분', description: '생명의 그릇', emoji: '🪴' },
  { id: 'mirror', label: '거울', description: '반영의 도구', emoji: '🪞' },
  { id: 'umbrella', label: '우산', description: '비의 방패', emoji: '☂️' },
  { id: 'door', label: '문', description: '경계의 통로', emoji: '🚪' },
  { id: 'streetlight', label: '가로등', description: '밤의 안내자', emoji: '🛋️' },
];

export function getObjectById(id: string): ObjectCard | undefined {
  return OBJECT_CARDS.find(obj => obj.id === id);
}
