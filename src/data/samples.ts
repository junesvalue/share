import type { SampleCase } from '../types';

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'sample-normal-delay',
    scenarioTag: '정상 입력',
    title: '샘플 1. 허브 정체로 인한 배송 지연 문의',
    description: '고객 문의, 배송 상태, 관련 정책이 모두 갖춰진 정상 케이스 (6분 이내 처리 목표 검증)',
    customerInquiry:
      '안녕하세요. 이틀 전에 주문한 무선 청소기 필터가 어제부터 계속 옥천 허브에만 머물러 있습니다. 이번 주 금요일까지는 꼭 받아야 하는데 언제쯤 도착할까요? 너무 늦어지면 보상이나 취소도 가능한지 알려주세요.',
    deliveryStage: '배송 지연 (허브 정체)',
    deliveryStatus:
      '택배사: CJ대한통운 / 12월 9일 19:40 출고 및 집하 완료 / 12월 10일 03:15 옥천HUB 간선 상차 대기 (연말 물량 급증으로 허브 처리 지연 안내 공지됨) / 최초 출고 예정일 준수 출고, 현재 1영업일 지연 상태.',
    selectedPolicyIds: ['pol-delay-hub'],
    customPolicyText: '',
  },
  {
    id: 'sample-normal-damage',
    scenarioTag: '정상 입력',
    title: '샘플 2. 배송 중 파손 상품 교환 문의',
    description: '파손 사진 증빙과 무상 교환 기준이 명확한 정상 케이스',
    customerInquiry:
      '방금 택배를 받았는데 박스 모서리가 완전히 찌그러져 있었고 안에 있던 세라믹 머그컵 손잡이가 부러져서 왔어요. 깨진 거라 바로 버리려고 하는데 새 상품으로 다시 보내주실 수 있나요? 배송비는 제가 안내도 되죠?',
    deliveryStage: '파손 / 회수 접수',
    deliveryStatus:
      '택배사: 한진택배 / 12월 11일 14:20 문 앞 배송 완료 / 상품가 24,000원 / 수령 당일 문의 접수 (수령 후 7일 이내 조건 충족).',
    selectedPolicyIds: ['pol-damage'],
    customPolicyText: '',
  },
  {
    id: 'sample-insufficient',
    scenarioTag: '정보 부족 입력',
    title: '샘플 3. 배송 이력·정책 근거 부족 케이스',
    description: '배송 상세 상태와 적용 정책이 비어 있어 AI가 [확인 필요]를 표기하고 부족 정보를 안내해야 하는 시나리오',
    customerInquiry:
      '지난주에 시킨 겨울 패딩이 아직도 안 왔어요. 배송 조회해보니 송장번호만 뜨고 아무 움직임이 없는데 오늘 바로 출발하는 건가요? 내일 출장이라 꼭 받아야 해요.',
    deliveryStage: '집하 대기 / 송장 등록',
    deliveryStatus: '송장 등록됨 (정확한 등록 일시 및 물류센터 실출고 여부 미확인)',
    selectedPolicyIds: [],
    customPolicyText: '',
  },
  {
    id: 'sample-pii',
    scenarioTag: '민감정보 포함 입력',
    title: '샘플 4. 개인정보(전화번호·주소·이메일) 포함 케이스',
    description: '민감정보 감지·차단 안내 및 원클릭 마스킹 기능을 검증하는 테스트 시나리오',
    customerInquiry:
      '배송 완료라고 뜨는데 집 앞에 물건이 없어요. 김민수이고 연락처는 010-4829-1920 입니다. 서울시 강남구 테헤란로 152 104동 1205호로 시켰는데 다른 동에 놓으신 것 같아요. 확인 후 minsu.kim@example.com 으로 회신 주세요.',
    deliveryStage: '배송 완료 (미수령 / 오배송)',
    deliveryStatus:
      '택배사: 롯데택배 / 12월 11일 11:05 배송 완료 스캔 (위탁 장소: 문 앞 표기 / 배송 완료 사진 미등록 상태).',
    selectedPolicyIds: ['pol-misdelivery'],
    customPolicyText: '',
  },
  {
    id: 'sample-senior-escalation',
    scenarioTag: '선임 검토 필요',
    title: '샘플 5. 4일간 미이동(분실 의심) 및 선환불 요구',
    description: '선임 검토 요청 -> 3분 이내 가이드 수령 -> 확정 및 복사 흐름을 검증하는 시나리오',
    customerInquiry:
      '주문한 지 일주일이 지났고 12월 7일 이후로 배송 조회가 아예 멈춰 있습니다. 택배 분실된 것 같은데 조사 결과를 또 며칠 기다리라는 건 말도 안 됩니다. 당장 오늘 선환불 처리해주시거나 새 제품으로 오늘 바로 재발송해 주세요.',
    deliveryStage: '장기 미이동 / 분실 의심',
    deliveryStatus:
      '택배사: 우체국택배 / 12월 7일 02:10 대전물류센터 도착 이후 96시간 이상 스캔 변동 없음 / 사고 조사 아직 미접수 상태 / 결제 금액 138,000원.',
    selectedPolicyIds: ['pol-lost-suspect'],
    customPolicyText: '',
  },
];
