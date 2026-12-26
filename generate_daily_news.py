#!/usr/bin/env python3
"""
서진이의 만능 카드 노트 — 월간 배치 '5종 데일리 미션' 통합 생성기 (v8: 월간 배치 · 6개월 중복 방지 · 과학+사회 융합)
- 한 번 실행으로 기본 30일치(--days 30)를 미리 생성해 ./content/daily_news.js에 저장:
  1) 📰 오늘의 어린이 신문 (과학·사회·경제·환경·기술·문화 200+ 주제, 6개월 중복 방지, 심화 3문제)
  2) 🧮 오늘의 사고력 수학 (요일별 단원 순환, 2문제 / 정답은 코드로 재계산 검증)
  3) 🏛️ 오늘의 역사 (각 날짜별 위키백과 '오늘의 역사' 실데이터 기반 + 2문제)
  4) 🏮 오늘의 신문 한자어 (비슷한 글자 함정 + 확장 어휘 2문제)
  5) 🌍 오늘의 세계 탐험 (36개국 순환 — 한 달 내 국가 중복 없음, 2문제)

v8 변경점
- 월간 배치 생성(기본 30일): 매일 작업 스케줄러를 돌릴 필요 없이 한 달에 한 번만 실행
- 자동 이어하기(Resume): 이미 생성된 날짜는 건너뛰고, 하루씩 완성될 때마다 즉시 저장
- 기존 앱 호환: daily_news.js 하단 자동 선택 스크립트가 오늘(KST) 날짜 데이터를 window.DAILY_NEWS_DATA에 자동 연결 (앱 JS 수정 불필요)
- 6개월(180일) 중복 방지: content/daily_news_history.json에 출제 주제 기록
- 주제 확장: 과학뿐 아니라 사회·경제·법·민주주의·환경·미디어·생활 상식까지 200+ 주제 수록
- Gemini 4 우선 탐색 + 타임아웃 90초 + 404 모델 자동 제외

사용법:
  python generate_daily_news.py                 # 오늘부터 30일치 생성 (이미 있는 날짜는 자동 건너뜀)
  python generate_daily_news.py --days 14       # 14일치만 생성
  python generate_daily_news.py --days 1        # 오늘 하루치만 생성
  python generate_daily_news.py --start 2027-01-01 --days 31  # 특정 시작일부터 생성
  python generate_daily_news.py --force         # 이미 생성된 날짜도 덮어쓰기
  python generate_daily_news.py --git-push      # 생성 후 content/daily_news.js 자동 GitHub 푸시
"""

# v9 추가 개선:
# - 오늘 기준 +30일 롤링 보충 (기존 날짜 유지 + 부족분 자동 채움, --min-buffer 지원)
# - HTTP 429/503 지수 백오프(Retry-After 지원) + 2차 검수 모델 폴백 + 실패 날짜 단독(workers=1) 2차 재시도
# - 안전 파싱(JSONDecoder.raw_decode + 응답 finishReason/blockReason 점검)
# - task_log.txt 누적 기록(512KB 초과 시 자동 정리)
# - 선택적 Git 자동 커밋·푸시(--git-push 또는 AUTO_GIT_PUSH=1, 대상 2개 파일만 스테이징)

import argparse
import ast
import datetime
import json
import operator
import os
import random
import re
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from email.utils import parsedate_to_datetime
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

KOREA_TIME = datetime.timezone(datetime.timedelta(hours=9))

DIFFICULTY = os.environ.get("DAILY_DIFFICULTY", "심화")  # "쉬움", "보통", "심화" 중 선택
DEFAULT_BATCH_DAYS = 30
DEFAULT_WORKERS = 3     # 기본 동시 병렬 생성 수(3일치 동시 진행, 429 방지)
DEDUP_WINDOW_DAYS = 180  # 6개월 중복 방지
ARCHIVE_KEEP_PAST_DAYS = 45  # daily_news.js에 유지할 과거 일수
MAX_ATTEMPTS = 5        # 검수 실패 시 재생성 최대 횟수
USE_REVIEW_PASS = True  # 2차 검수가 꺼져 있으면 발행을 중단
REQUEST_TIMEOUT = 90    # 모델 호출 단일 타임아웃(초) — 상위 모델 응답 대기
TRANSIENT_HTTP_CODES = (429, 500, 502, 503, 504)
TRANSIENT_RETRIES_PER_MODEL = 2  # 429/503 발생 시 모델당 추가 대기 재시도 횟수
MAX_LOG_BYTES = 512 * 1024       # task_log.txt 최대 크기(512KB 초과 시 최근 절반 유지)

DIFFICULTY_PROFILES = {
    "쉬움": {
        "grade": "초등학교 1학년",
        "length": "짧고 쉬운 한국어 2~3문장(공백 포함 100~150자)",
        "quiz_rule": "오답 보기는 정답과 확실히 구분되게 쉽게 만들어 줘.",
    },
    "보통": {
        "grade": "초등학교 1~2학년",
        "length": "자연스러운 한국어 3~4문장(공백 포함 160~240자)",
        "quiz_rule": "초등 저학년이 지문을 꼼꼼히 읽으면 풀 수 있는 적당한 난이도로 만들어 줘.",
    },
    "심화": {
        "grade": "초등학교 2~3학년",
        "length": "'현상/사례 → 왜 그런지(원리·이유) → 우리 생활과의 연결' 순서로 짜인 알찬 5~6문장(공백 포함 280~360자)",
        "quiz_rule": (
            "오답 보기를 그럴듯하게 만들어 대충 읽으면 헷갈리게 하고, "
            "추론 문제는 본문에 직접 적히지 않은 새로운 상황에 원리를 적용하게 해 줘."
        ),
    },
}

TREND_SCIENCE_QUERIES = [
    "우주 로켓 OR 위성 OR 달 탐사 OR 화성 과학",
    "인공지능 AI OR 로봇 OR 미래 기술 과학",
    "기후 변화 OR 친환경 에너지 OR 배터리 과학",
    "신기한 동물 OR 생태계 OR 공룡 화석 발견",
    "빛 OR 소리 OR 전기 OR 최신 과학 연구 발견",
]

# 6개월(180일+) 이상 중복 없이 돌릴 수 있는 과학·사회·경제·환경·문화·생활 융합 주제 풀 (총 204개)
# 형식: (카테고리, 주제 설명)
DAILY_TOPIC_POOL = [
    # ── 1. 사회 · 민주주의 · 법 · 공동체 (34개) ──
    ("사회·민주주의", "다수결의 원칙과 소수의 의견을 존중해야 하는 까닭"),
    ("사회·법", "규칙과 법이 필요한 이유와 신호등·횡단보도 같은 약속의 역할"),
    ("사회·세금", "어른들이 내는 세금이 학교·도로·소방서로 돌아오는 과정"),
    ("사회·선거", "대표를 뽑는 선거와 비밀투표가 중요한 까닭"),
    ("사회·지방자치", "우리 동네 일을 스스로 정하는 시청·구청·주민센터의 역할"),
    ("사회·공공기관", "소방서·경찰서·도서관·보건소 같은 공공기관이 하는 일"),
    ("사회·권리와의무", "어린이의 권리와 함께 지켜야 할 책임(의무)의 균형"),
    ("사회·인구", "저출생과 고령화가 우리 동네 학교와 일자리에 미치는 변화"),
    ("사회·다문화", "서로 다른 문화와 언어를 가진 이웃과 함께 살아가는 방법"),
    ("사회·교통", "대중교통(버스·지하철·기차)이 도시의 교통 혼잡을 줄이는 원리"),
    ("사회·도시와촌락", "도시와 농어촌이 서로 필요한 것을 주고받으며 돕는 관계"),
    ("사회·복지", "몸이 불편하거나 도움이 필요한 이웃을 위한 배리어프리(무장애) 시설"),
    ("사회·언론", "신문과 방송이 사실을 확인해 알리는 역할과 가짜 뉴스 구별법"),
    ("사회·저작권", "다른 사람이 만든 그림·글·음악을 지켜 주는 저작권의 의미"),
    ("사회·개인정보", "이름·주소·비밀번호 같은 개인정보를 인터넷에서 지켜야 하는 까닭"),
    ("사회·갈등해결", "서로 의견이 다를 때 타협과 양보로 문제를 해결하는 방법"),
    ("사회·봉사", "대가 없이 이웃과 지역을 돕는 자원봉사의 가치"),
    ("사회·안전", "지진·화재·태풍 같은 재난에 대비하는 대피 요령과 안전 표지판"),
    ("사회·노동", "여러 직업이 서로 연결되어 빵 하나가 식탁에 오르기까지의 과정(분업)"),
    ("사회·국제기구", "유엔(UN)과 유니세프처럼 세계 여러 나라가 힘을 합치는 기구"),
    ("사회·문화유산", "옛날 건물과 유물을 문화유산으로 지정해 보존하는 까닭"),
    ("사회·지도", "지도의 기호·방위표·축척이 길을 찾는 데 도움을 주는 원리"),
    ("사회·통신", "편지·전보에서 스마트폰까지 사람들이 소식을 전하는 방법의 변화"),
    ("사회·공정무역", "초콜릿과 커피를 만드는 농부에게 정당한 값을 주는 공정무역"),
    ("사회·디지털예절", "인터넷 댓글과 게임 채팅에서 지켜야 할 디지털 예절(네티켓)"),
    ("사회·도서관", "공공도서관에서 책을 빌려 돌려주는 공유의 약속과 분류 번호"),
    ("사회·우편", "우표와 우편번호로 편지가 전국 곳곳에 정확히 배달되는 과정"),
    ("사회·표준시", "세계 여러 나라의 시간이 다른 이유와 표준시의 약속"),
    ("사회·스포츠정신", "경기 규칙을 지키고 상대를 존중하는 페어플레이 정신"),
    ("사회·전통시장", "전통시장과 대형마트의 특징과 지역 상권의 역할"),
    ("사회·주거", "한옥·아파트·이글루처럼 기후와 환경에 따라 달라지는 집의 모습"),
    ("사회·의복", "더운 나라와 추운 나라의 전통 옷이 자연환경에 맞춰 발달한 까닭"),
    ("사회·식문화", "쌀·밀·옥수수 등 지역 기후에 따라 달라지는 세계의 주식"),
    ("사회·평화", "나라 사이 분쟁을 대화와 외교로 풀어야 하는 까닭"),

    # ── 2. 경제 · 금융 · 소비 (26개) ──
    ("경제·화폐", "물물교환의 불편함을 해결하기 위해 돈(화폐)이 만들어진 까닭"),
    ("경제·수요공급", "사고 싶은 사람이 많으면 가격이 오르고, 물건이 많으면 내리는 원리"),
    ("경제·기회비용", "용돈으로 하나를 선택하면 다른 하나를 포기해야 하는 선택과 기회비용"),
    ("경제·저축", "은행에 돈을 맡기면 이자가 붙고, 그 돈이 다시 쓰이는 원리"),
    ("경제·현명한소비", "꼭 필요한 것(필요)과 갖고 싶은 것(욕구)을 구별하는 용돈 관리"),
    ("경제·물가", "똑같은 돈으로 살 수 있는 물건이 줄어드는 물가 상승(인플레이션)"),
    ("경제·무역", "나라마다 잘 만드는 물건을 서로 사고파는 무역의 이유"),
    ("경제·환율", "외국 여행을 갈 때 돈을 바꾸는 환율이 변하는 이유"),
    ("경제·광고", "광고가 물건을 알리는 장점과 과장 광고를 조심해야 하는 까닭"),
    ("경제·바코드", "마트 계산대에서 바코드와 QR코드로 가격을 빠르게 읽는 원리"),
    ("경제·신용", "약속을 잘 지키는 믿음(신용)이 경제생활에서 중요한 까닭"),
    ("경제·생산유통", "농장에서 수확한 사과가 도매시장과 마트를 거쳐 집에 오는 유통 과정"),
    ("경제·친환경소비", "필요한 만큼만 사고 오래 쓰는 가치 소비와 재사용의 경제적 효과"),
    ("경제·공유경제", "공공자전거·도서관처럼 여럿이 함께 빌려 쓰는 공유 경제"),
    ("경제·기업", "기업이 물건과 서비스를 만들고 일자리를 늘리는 역할"),
    ("경제·보험", "갑작스러운 사고나 질병에 대비해 여럿이 조금씩 돈을 모으는 보험의 원리"),
    ("경제·특허", "새로운 발명품을 만든 사람의 권리를 지켜 주는 특허 제도"),
    ("경제·단위가격", "묶음 상품과 낱개 상품 중 무엇이 더 합리적인지 단위 가격으로 비교하기"),
    ("경제·디지털결제", "현금 없이 카드나 스마트폰으로 결제할 때 돈이 이동하는 원리"),
    ("경제·계절가격", "겨울 딸기와 여름 수박처럼 제철에 따라 과일 값이 달라지는 이유"),
    ("경제·희소성", "사람들이 원하는 것은 많은데 자원은 한정되어 있는 희소성"),
    ("경제·분업", "일을 나누어 맡으면 더 빠르고 정확하게 만들 수 있는 분업의 힘"),
    ("경제·리콜", "물건에 결함이 발견되었을 때 회사가 회수해 고쳐 주는 리콜 제도"),
    ("경제·원산지", "식품 포장에 적힌 원산지 표시와 소비기한을 확인해야 하는 까닭"),
    ("경제·기부", "어려운 이웃을 위해 돈이나 물건을 나누는 기부의 선순환"),
    ("경제·자동화", "키오스크와 무인 매장이 늘어나는 이유와 사람이 꼭 필요한 일"),

    # ── 3. 물질 · 물리 · 에너지 (34개) ──
    ("과학·물질", "물의 세 가지 상태(고체·액체·기체)와 물이 증발·응결하는 까닭"),
    ("과학·자석", "자석이 끌어당기는 물체와 끌어당기지 못하는 물체의 차이"),
    ("과학·혼합물", "섞여 있는 물질을 체·거름종이·자석으로 분리하는 방법과 원리"),
    ("과학·성질", "금속·플라스틱·유리·나무의 성질에 따라 쓰임새가 달라지는 까닭"),
    ("과학·소리", "소리는 물체의 떨림(진동)으로 만들어지고 공기를 통해 전달되는 원리"),
    ("과학·소리의특성", "소리의 높낮이와 크기가 달라지는 까닭과 악기의 원리"),
    ("과학·빛", "빛이 곧게 나아가서 그림자가 생기고 크기가 변하는 원리"),
    ("과학·반사", "거울에서 빛이 반사되는 원리와 잠망경·자동차 사이드미러"),
    ("과학·굴절", "물속 빨대가 꺾여 보이는 빛의 굴절과 돋보기의 원리"),
    ("과학·무지개", "하얀 햇빛이 물방울을 지나며 여러 색으로 나뉘는 무지개 원리"),
    ("과학·힘", "로켓이 가스를 아래로 뿜어 하늘로 올라가는 작용과 반작용"),
    ("과학·전기", "전지·전선·전구로 만드는 전기 회로와 불이 켜지는 조건"),
    ("과학·도체부도체", "전기가 잘 통하는 도체와 통하지 않는 부도체, 감전 예방법"),
    ("과학·마찰력", "마찰력이 있어서 걸을 수 있는 장점과 줄여야 할 때의 사례"),
    ("과학·중력", "지구가 모든 물체를 아래로 당기는 중력과 우주에서의 무중력"),
    ("과학·부력", "무거운 쇠로 만든 배가 물에 가라앉지 않고 뜨는 부력의 원리"),
    ("과학·지레", "시소와 병따개처럼 작은 힘으로 무거운 물체를 드는 지레의 원리"),
    ("과학·도르래", "국기 게양대와 엘리베이터에 쓰이는 도르래가 힘을 덜어 주는 원리"),
    ("과학·열전달", "금속 숟가락이 빨리 뜨거워지는 열의 전도와 냄비 손잡이"),
    ("과학·대류", "따뜻한 공기는 위로 올라가고 차가운 공기는 내려가는 대류 현상"),
    ("과학·단열", "보온병과 겨울 패딩이 열이 빠져나가지 않게 막아 주는 단열 원리"),
    ("과학·용해", "소금과 설탕이 물에 녹는 용해와 따뜻한 물에서 더 잘 녹는 까닭"),
    ("과학·산과염기", "레몬즙(산성)과 비눗물(염기성)의 성질과 리트머스 종이 반응"),
    ("과학·연소", "불이 붙기 위해 필요한 세 가지 조건(탈 물질·산소·발화점)과 소화 원리"),
    ("과학·정전기", "겨울철 스웨터를 벗을 때 따닥 소리가 나는 정전기의 원리"),
    ("과학·기압", "빨대로 음료를 빨아올릴 때 숨어 있는 공기의 힘(기압)"),
    ("과학·표면장력", "소금쟁이가 물 위에 떠서 걸을 수 있는 물의 표면장력"),
    ("과학·모세관", "종이타월 끝을 물에 대면 물이 위로 스며 올라가는 모세관 현상"),
    ("과학·관성", "버스가 갑자기 멈추면 몸이 앞으로 쏠리는 관성의 법칙"),
    ("과학·탄성", "고무줄과 용수철이 늘어났다가 원래 모양으로 돌아오는 탄성"),
    ("과학·친환경에너지", "태양광·풍력·수력 같은 재생에너지가 전기를 만드는 원리"),
    ("과학·배터리", "스마트폰과 전기차에 들어가는 이차전지가 충전과 방전을 반복하는 원리"),
    ("과학·초음파", "사람 귀에는 안 들리지만 박쥐와 병원 검사에 쓰이는 초음파"),
    ("과학·비행기", "무거운 비행기가 날개 모양 덕분에 하늘에 뜨는 양력의 원리"),

    # ── 4. 생명 · 동물 · 식물 · 인체 (34개) ──
    ("과학·탈바꿈", "나비·개구리 같은 동물의 한살이(완전탈바꿈·불완전탈바꿈)"),
    ("과학·광합성", "식물이 햇빛·물·이산화탄소로 스스로 양분을 만드는 광합성"),
    ("과학·적응", "사막여우의 큰 귀와 북극여우의 작은 귀처럼 환경에 맞춘 동물의 적응"),
    ("과학·씨앗", "민들레·도꼬마리·봉선화 씨앗이 멀리 퍼지는 다양한 전략"),
    ("과학·먹이사슬", "생산자·소비자·분해자가 이어져 생태계 균형을 이루는 먹이사슬"),
    ("과학·보호색", "카멜레온과 나뭇잎벌레가 천적의 눈을 피하는 보호색과 의태"),
    ("과학·겨울잠", "곰과 개구리가 먹이가 적은 겨울을 버티기 위해 겨울잠을 자는 까닭"),
    ("과학·철새", "제비와 기러기가 계절에 따라 수천 km를 이동하는 철새의 나침반"),
    ("과학·공생", "흰동가리와 말미잘, 악어와 악어새처럼 서로 돕는 공생 관계"),
    ("과학·곤충", "머리·가슴·배와 다리 6개를 가진 곤충과 거미의 차이"),
    ("과학·포유류", "고래와 박쥐가 물고기나 새가 아니라 포유류인 까닭"),
    ("과학·식물뿌리", "식물의 뿌리가 물을 흡수하고 땅에 몸을 단단히 고정하는 역할"),
    ("과학·증산작용", "식물 잎의 기공으로 물이 수증기가 되어 나가는 증산 작용"),
    ("과학·미생물", "요구르트와 김치를 만드는 이로운 미생물과 식중독을 일으키는 세균"),
    ("과학·곰팡이", "빵에 피는 곰팡이가 따뜻하고 축축한 곳에서 잘 자라는 까닭"),
    ("과학·벌과수분", "꿀벌이 꽃가루를 옮겨 열매가 맺히게 돕는 수분과 꿀벌 감소 문제"),
    ("과학·인체뼈", "우리 몸을 지탱하고 장기를 보호하는 뼈와 관절, 근육의 협력"),
    ("과학·심장혈액", "심장이 펌프처럼 혈액을 온몸으로 보내 산소와 영양소를 나르는 과정"),
    ("과학·호흡", "코와 폐로 산소를 들이마시고 이산화탄소를 내보내는 호흡의 원리"),
    ("과학·소화", "입·식도·위·작은창자를 거치며 음식이 영양소로 흡수되는 소화 과정"),
    ("과학·면역", "우리 몸에 들어온 바이러스와 싸우는 백혈구와 예방접종(백신)의 원리"),
    ("과학·뇌와신경", "뜨거운 것을 만졌을 때 손을 바로 떼는 신경 신호와 뇌의 역할"),
    ("과학·눈과시각", "빛이 눈의 수정체를 지나 망막에 맺혀 사물을 보게 되는 원리"),
    ("과학·수면", "잠을 자는 동안 뇌가 기억을 정리하고 몸이 자라는 수면의 과학"),
    ("과학·지문", "사람마다 손가락 끝 무늬(지문)가 모두 다른 까닭과 쓰임새"),
    ("과학·하품딸꾹질", "하품과 딸꾹질이 생기는 몸속 신호와 역할"),
    ("과학·치아", "앞니·송곳니·어금니의 모양이 다른 이유와 충치가 생기는 원리"),
    ("과학·동물감각", "개의 뛰어난 후각과 뱀의 열 감지처럼 인간과 다른 동물의 감각"),
    ("과학·심해생물", "햇빛이 닿지 않고 수압이 높은 깊은 바다에 사는 심해 생물의 특징"),
    ("과학·공룡화석", "공룡 발자국과 뼈 화석으로 옛날 생태계를 추리하는 방법"),
    ("과학·멸종위기", "서식지 파괴로 사라져 가는 멸종위기 동물과 생태통로의 역할"),
    ("과학·산호초", "바다의 열대우림이라 불리는 산호초가 바닷물 온도 상승에 약한 까닭"),
    ("과학·나무나이테", "나무의 나이테 간격으로 옛날 날씨와 나이를 알아내는 방법"),
    ("과학·혈액형", "사람의 피가 붉은 이유(헤모글로빈)와 산소 운반의 비밀"),

    # ── 5. 지구 · 우주 · 환경 · 기후 (34개) ──
    ("지구·자전", "지구가 스스로 돌아(자전) 낮과 밤이 번갈아 생기는 원리"),
    ("지구·공전계절", "지구가 기울어진 채 태양 둘레를 돌아 사계절이 생기는 원리"),
    ("우주·달모양", "달이 스스로 빛나지 않는데 날마다 초승달·보름달로 바뀌는 까닭"),
    ("우주·일식월식", "태양·지구·달이 일직선에 놓일 때 일어나는 일식과 월식"),
    ("지구·지층화석", "물과 바람이 쌓은 퇴적암 지층이 만들어지는 순서"),
    ("지구·물순환", "바닷물이 증발해 구름·비·눈이 되어 다시 바다로 돌아가는 물의 순환"),
    ("지구·화산", "땅속 마그마가 뿜어져 나오는 화산 활동과 현무암·화강암의 차이"),
    ("지구·지진", "지구의 지각판이 부딪히며 땅이 흔들리는 지진의 원리"),
    ("지구·태풍", "따뜻한 바다에서 수증기를 먹고 커지는 태풍의 발생과 태풍의 눈"),
    ("지구·바람", "바다와 육지의 온도 차이로 낮과 밤에 부는 해풍과 육풍"),
    ("지구·안개이슬", "아침 풀잎에 이슬이 맺히고 겨울 창문에 성에가 끼는 까닭"),
    ("지구·밀물썰물", "달과 태양의 끌어당기는 힘으로 바닷물이 오르내리는 밀물과 썰물"),
    ("지구·갯벌", "바다의 오염 물질을 정화하고 생물을 키우는 갯벌의 가치"),
    ("지구·강과지형", "강 상류의 뾰족한 돌과 하류의 둥근 조약돌이 달라지는 침식과 퇴적"),
    ("우주·태양계", "수성·금성·지구·화성 같은 암석 행성과 목성·토성 같은 가스 행성의 차이"),
    ("우주·별자리", "계절마다 밤하늘에 보이는 별자리가 달라지는 까닭과 북극성"),
    ("우주·망원경", "우주망원경이 땅 위 망원경보다 먼 우주를 더 또렷하게 찍는 까닭"),
    ("우주·인공위성", "날씨 예보·통신·길 안내를 돕는 인공위성이 떨어지지 않는 원리"),
    ("우주·우주정거장", "우주비행사들이 국제우주정거장에서 밥 먹고 잠자는 방법"),
    ("우주·혜성유성", "얼음과 먼지로 된 혜성과 밤하늘 별똥별(유성)의 차이"),
    ("우주·오로라", "태양에서 날아온 입자가 지구 자기장과 만나 빛나는 오로라"),
    ("환경·온실효과", "이산화탄소가 늘어나 지구가 더워지는 지구온난화와 온실효과"),
    ("환경·탄소중립", "배출하는 탄소와 흡수하는 탄소를 같게 맞추는 탄소중립 실천법"),
    ("환경·분리배출", "페트병 라벨을 떼고 헹궈 버려야 제대로 재활용되는 까닭"),
    ("환경·미세플라스틱", "버려진 플라스틱이 잘게 부서져 바다와 식탁으로 돌아오는 과정"),
    ("환경·미세먼지", "초미세먼지가 호흡기에 해로운 이유와 숲이 공기를 맑게 하는 힘"),
    ("환경·물부족", "지구 표면의 70%가 물인데도 마실 물이 부족한 까닭"),
    ("환경·열섬현상", "여름철 도심이 숲이나 시골보다 더 뜨거운 도시 열섬 현상"),
    ("환경·음식물쓰레기", "남긴 음식이 버려질 때 온실가스가 늘어나는 이유와 줄이는 습관"),
    ("환경·업사이클링", "버려질 물건에 디자인을 더해 새 가치를 만드는 업사이클링"),
    ("지구·북극남극", "북극은 바다 위의 얼음, 남극은 대륙 위의 얼음이라는 차이"),
    ("지구·사막화", "숲이 사라지며 땅이 메말라 가는 사막화와 나무 심기의 중요성"),
    ("지구·번개천둥", "번개가 번쩍인 뒤 몇 초 후에 천둥소리가 들리는 빛과 소리의 속도 차이"),
    ("지구·지하자원", "석유·석탄 같은 화석연료가 만들어지는 데 수천만 년이 걸리는 까닭"),

    # ── 6. 기술 · AI · 컴퓨터 · 미래 (22개) ──
    ("기술·AI", "인공지능이 수많은 사진 데이터를 학습해 고양이를 구별하는 원리"),
    ("기술·로봇센서", "로봇청소기가 벽에 부딪히지 않고 방을 청소하는 센서의 원리"),
    ("기술·코딩", "컴퓨터에게 일을 시킬 때 정확한 순서(알고리즘)가 중요한 까닭"),
    ("기술·이진법", "컴퓨터가 모든 글자와 그림을 0과 1 두 숫자로 저장하는 원리"),
    ("기술·GPS", "하늘의 GPS 위성 여러 개가 내 스마트폰 위치를 정확히 찾는 원리"),
    ("기술·자율주행", "자율주행차가 카메라·레이더·라이다로 도로를 인식하는 방법"),
    ("기술·3D프린터", "재료를 한 층씩 쌓아 입체 물건을 만드는 3D 프린터의 원리"),
    ("기술·드론", "프로펠러 4개가 서로 다른 방향으로 돌아 균형을 잡는 드론의 원리"),
    ("기술·인터넷", "바다 밑 해저 광케이블을 통해 지구 반대편과 영상통화가 되는 원리"),
    ("기술·와이파이", "선 없이 보이지 않는 전파로 인터넷을 연결하는 와이파이의 원리"),
    ("기술·터치스크린", "손가락 끝의 미세한 전기를 감지해 반응하는 스마트폰 터치스크린"),
    ("기술·암호화", "인터넷에서 비밀번호를 안전하게 지키기 위해 글자를 바꾸는 암호의 원리"),
    ("기술·VR_AR", "완전한 가상 세계(VR)와 현실에 정보를 겹치는 증강현실(AR)의 차이"),
    ("기술·반도체", "스마트폰과 컴퓨터의 두뇌 역할을 하는 반도체 칩의 원리"),
    ("기술·스마트팜", "센서와 자동 제어로 온도·습도·빛을 맞춰 작물을 키우는 스마트팜"),
    ("기술·자기부상열차", "자석의 밀어내는 힘으로 선로 위에 떠서 빠르게 달리는 자기부상열차"),
    ("기술·방수소재", "연꽃 잎의 미세 돌기 구조를 본떠 만든 방수 섬유(생체모방 기술)"),
    ("기술·벨크로", "도꼬마리 씨앗의 갈고리 모양에서 아이디어를 얻은 찍찍이(벨크로)"),
    ("기술·LED", "옛날 백열전구보다 전기를 적게 쓰고 오래가는 LED 조명의 원리"),
    ("기술·번역AI", "외국어 문장의 문맥을 파악해 실시간으로 통역하는 AI 번역 기술"),
    ("기술·수소차", "수소와 산소가 만나 전기를 만들고 물만 배출하는 수소전기차의 원리"),
    ("기술·지문안면인식", "비밀번호 대신 사람의 고유한 신체 특징을 쓰는 생체 인식 보안"),

    # ── 7. 문화 · 언어 · 예술 · 심리 · 생활 상식 (20개) ──
    ("문화·한글", "발음 기관의 모양을 본떠 과학적으로 만든 한글의 창제 원리"),
    ("문화·책의역사", "점토판·파피루스·한지·금속활자에서 전자책까지 기록 매체의 발전"),
    ("문화·달력", "태양의 움직임을 따른 양력과 달의 모양을 따른 음력의 차이"),
    ("문화·시계", "해시계·물시계에서 기계식 시계와 원자시계까지 시간 측정의 발전"),
    ("문화·건축", "무거운 돌다리가 무너지지 않고 무게를 분산하는 아치 구조의 비밀"),
    ("문화·색채", "신호등에 빨강·노랑·초록을 쓰고 구급차 글자를 거꾸로 적는 까닭"),
    ("문화·음악", "현악기·관악기·타악기가 소리를 내는 서로 다른 방법"),
    ("문화·미술원근법", "평면 종이 위에 먼 것은 작게, 가까운 것은 크게 그리는 원근법"),
    ("문화·발효음식", "김치·된장·치즈·요구르트처럼 미생물이 맛과 보관 기간을 늘리는 발효"),
    ("문화·향신료", "옛날 후추와 소금이 금만큼 귀했던 이유와 음식 보관의 역사"),
    ("심리·착시", "같은 길이의 선도 주변 모양에 따라 다르게 보이는 눈의 착시 현상"),
    ("심리·기억", "한 번에 외우기보다 간격을 두고 복습할 때 오래 남는 기억의 원리"),
    ("심리·공감", "다른 사람의 표정과 말투를 보고 마음을 헤아리는 공감 능력"),
    ("심리·습관", "작은 행동을 매일 같은 시간에 반복하면 뇌가 자동화하는 습관의 힘"),
    ("생활·비누", "기름때와 물이 잘 안 섞이는데 비누를 쓰면 깨끗이 씻기는 원리"),
    ("생활·냉장고", "액체가 기체로 증발할 때 주변 열을 빼앗아 음식을 차갑게 유지하는 냉장고"),
    ("생활·전자레인지", "음식 속 물 분자를 빠르게 진동시켜 속부터 데우는 전자레인지의 원리"),
    ("생활·지퍼", "양쪽 이빨 모양 고리가 엇갈려 맞물리며 닫히는 지퍼의 발명"),
    ("생활·안전벨트", "차가 급정거할 때만 딱 걸려 몸을 잡아 주는 안전벨트의 잠금 원리"),
    ("생활·소화기", "불이 났을 때 안전핀을 뽑고 바람을 등지고 쏘는 소화기 사용 원리"),
]

# 요일별 '오늘의 수학 단원' 후보 (초등 2~3학년 심화)
MATH_FOCUS = {
    0: ["곱셈(묶음) 문장제", "곱셈구구를 활용한 규칙·퍼즐"],
    1: ["시각과 시간(분·시간 덧셈·뺄셈)", "길이(cm·m) 계산과 비교"],
    2: ["분수의 크기 비교와 전체의 몇 분의 몇 구하기(정답은 자연수로 떨어지게)", "수 카드로 가장 큰 수·작은 수 만들기"],
    3: ["수 규칙 찾기(더하는 수가 변하는 수열 포함)", "도형·모양 배열의 규칙(개수 세기)"],
    4: ["세 자리 수 덧셈·뺄셈 빈칸 퍼즐", "받아올림·받아내림이 있는 계산 문장제"],
    5: ["나눗셈 기초(똑같이 나누기, 몫과 나머지)", "나머지가 있는 나눗셈 문장제"],
    6: ["논리·경우의 수(줄 서기, 옷 짝 맞추기 등 간단한 것)", "나이·거꾸로 풀기(역계산) 문장제"],
}

# 36개국 순환 (월간 30일 배치 내 국가 중복 0)
WORLD_COUNTRIES_POOL = [
    "일본", "프랑스", "이탈리아", "이집트", "브라질", "호주", "캐나다", "스위스",
    "영국", "독일", "스페인", "그리스", "인도", "태국", "베트남", "멕시코",
    "페루", "노르웨이", "아이슬란드", "케냐", "튀르키예", "뉴질랜드", "네덜란드", "핀란드",
    "스웨덴", "오스트리아", "포르투갈", "폴란드", "모로코", "남아프리카공화국",
    "아르헨티나", "칠레", "인도네시아", "싱가포르", "몽골", "체코",
]

# 가성비·품질 균형 우선 모델 순서 (Gemini 4 Helium 최우선 → Flash/Neon/Hydrogen → Gemini 3.x Flash → Lite)
FAST_MODEL_PRIORITY = [
    "gemini-4-helium",
    "gemini-4-flash",
    "gemini-4-neon",
    "gemini-4-hydrogen",
    "gemini-4.0-flash",
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-4-carbon",
    "gemini-3.5-flash-lite",
]

FALLBACK_MODELS = [
    "gemini-4-helium",
    "gemini-4-neon",
    "gemini-4-hydrogen",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-3.5-flash-lite",
]

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_PATH = os.path.join(BASE_DIR, "content", "daily_news.js")
HISTORY_PATH = os.path.join(BASE_DIR, "content", "daily_news_history.json")
LOG_PATH = os.path.join(BASE_DIR, "task_log.txt")


IO_LOCK = threading.Lock()
MODEL_LOCK = threading.Lock()


def rotate_log_if_needed():
    """task_log.txt가 MAX_LOG_BYTES를 넘으면 최근 절반만 남긴다(이전 오류 이력 보존)."""
    try:
        if os.path.exists(LOG_PATH) and os.path.getsize(LOG_PATH) > MAX_LOG_BYTES:
            with open(LOG_PATH, "rb") as f:
                data = f.read()
            keep = data[-(MAX_LOG_BYTES // 2):]
            nl = keep.find(b"\n")
            if nl != -1:
                keep = keep[nl + 1:]
            header = "[... 이전 로그 자동 정리됨 ...]\n".encode("utf-8")
            with open(LOG_PATH, "wb") as f:
                f.write(header + keep)
    except Exception:
        pass


def log(msg: str):
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    tid = threading.current_thread().name
    prefix = f"[{tid}] " if tid != "MainThread" else ""
    line = f"[{ts}] {prefix}{msg}"
    with IO_LOCK:
        try:
            print(line, flush=True)
        except Exception:
            pass
        try:
            with open(LOG_PATH, "a", encoding="utf-8") as f:
                f.write(line + "\n")
        except Exception:
            pass


def strip_html(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _is_valid_archive_entry(item) -> bool:
    """저장된 하루치 데이터가 최소 스키마를 만족하는지 점검한다."""
    if not isinstance(item, dict) or not item.get("date"):
        return False
    qs = item.get("questions")
    ex = item.get("extras")
    if not isinstance(qs, list) or len(qs) != 3 or not isinstance(ex, dict):
        return False
    for key in ("math", "history", "hanja", "world"):
        sec = ex.get(key)
        if not isinstance(sec, dict) or not isinstance(sec.get("questions"), list) or len(sec["questions"]) != 2:
            return False
    return True


def _decode_json_after_marker(text: str, marker_pattern: str):
    """JS 변수 대입문(= 뒤)의 첫 JSON 객체를 포맷/공백 변화에 무관하게 안전 디코딩한다."""
    m = re.search(marker_pattern, text)
    if not m:
        return None
    idx = text.find("{", m.end())
    if idx == -1:
        return None
    decoder = json.JSONDecoder()
    obj, _ = decoder.raw_decode(text, idx)
    return obj


# ───────────────────────── 아카이브 · 6개월 이력 관리 ─────────────────────────

def load_existing_archive() -> dict:
    """기존 content/daily_news.js에서 날짜별 아카이브(dict)를 안전하게 읽어온다."""
    if not os.path.exists(OUTPUT_PATH):
        return {}
    try:
        with open(OUTPUT_PATH, "r", encoding="utf-8") as f:
            text = f.read()

        # v8/v9 월간 아카이브 포맷 (raw_decode 사용 — 뒷부분 IIFE 변경·공백에 무관)
        data = _decode_json_after_marker(text, r"window\.DAILY_NEWS_ARCHIVE\s*=")
        if isinstance(data, dict):
            valid = {
                k: v for k, v in data.items()
                if isinstance(k, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", k) and _is_valid_archive_entry(v)
            }
            dropped = len(data) - len(valid)
            if dropped > 0:
                log(f"[안내] 손상·미완성 아카이브 항목 {dropped}건을 제외했습니다(자동 재생성 대상).")
            return valid

        # 기존 v7 단일 날짜 포맷 마이그레이션
        item = _decode_json_after_marker(text, r"window\.DAILY_NEWS_DATA\s*=")
        if _is_valid_archive_entry(item):
            return {item["date"]: item}
    except Exception as e:
        log(f"[안내] 기존 daily_news.js 읽기 실패({e}) — 빈 아카이브로 진행합니다.")
    return {}


def load_topic_history() -> list:
    """6개월 중복 방지용 주제 이력 로드: [{"date": "YYYY-MM-DD", "topic": "...", "category": "...", "title": "..."}]"""
    if not os.path.exists(HISTORY_PATH):
        return []
    try:
        with open(HISTORY_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            return data
    except Exception as e:
        log(f"[안내] 주제 이력 파일 읽기 건너뜀({e})")
    return []


def save_topic_history(history: list):
    os.makedirs(os.path.dirname(HISTORY_PATH), exist_ok=True)
    # 최대 400일치만 유지
    trimmed = sorted(history, key=lambda x: x.get("date", ""))[-400:]
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=os.path.dirname(HISTORY_PATH), delete=False) as f:
            temp_path = f.name
            json.dump(trimmed, f, ensure_ascii=False, indent=2)
        os.replace(temp_path, HISTORY_PATH)
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


def pick_non_repeating_topic(target_date: datetime.date, history: list):
    """최근 180일(6개월) 내 사용되지 않은 주제를 선택한다. 과학/사회 카테고리가 고르게 섞이도록 선택."""
    cutoff = (target_date - datetime.timedelta(days=DEDUP_WINDOW_DAYS)).isoformat()
    target_iso = target_date.isoformat()

    recent_topics = set()
    recent_major_cats = []
    for rec in history:
        d = rec.get("date", "")
        if cutoff <= d < target_iso:
            if rec.get("topic"):
                recent_topics.add(rec["topic"])
            if rec.get("category"):
                recent_major_cats.append((d, rec["category"].split("·")[0]))

    # 직전 2일과 같은 대분류(과학/사회/경제/지구/우주/환경/기술/문화/심리/생활)는 가급적 피함
    recent_major_cats.sort(key=lambda x: x[0])
    last_cats = {c for _, c in recent_major_cats[-2:]}

    unused = [(cat, topic) for cat, topic in DAILY_TOPIC_POOL if topic not in recent_topics]
    if not unused:
        # 204개 풀이 180일 안에 다 찰 일은 없지만 안전장치
        unused = list(DAILY_TOPIC_POOL)

    varied = [(cat, topic) for cat, topic in unused if cat.split("·")[0] not in last_cats]
    pool = varied if varied else unused
    return random.choice(pool)


def write_daily_news_js(archive: dict, today_ref: datetime.date):
    """월간 아카이브와 오늘 날짜 자동 선택 IIFE를 content/daily_news.js에 원자적으로 저장한다."""
    cutoff = (today_ref - datetime.timedelta(days=ARCHIVE_KEEP_PAST_DAYS)).isoformat()
    pruned = {k: v for k, v in sorted(archive.items()) if k >= cutoff}
    if not pruned and archive:
        latest_key = sorted(archive.keys())[-1]
        pruned = {latest_key: archive[latest_key]}

    keys = sorted(pruned.keys())
    range_label = f"{keys[0]} ~ {keys[-1]} ({len(keys)}일치)" if keys else "비어 있음"

    selector_iife = """(function () {
  var archive = window.DAILY_NEWS_ARCHIVE || {};
  var keys = Object.keys(archive).sort();
  if (!keys.length) { window.DAILY_NEWS_DATA = null; return; }
  var now = new Date();
  var kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  var today = kst.toISOString().slice(0, 10);
  if (archive[today]) {
    window.DAILY_NEWS_DATA = archive[today];
  } else {
    var past = keys.filter(function (k) { return k <= today; });
    var pick = past.length ? past[past.length - 1] : keys[0];
    window.DAILY_NEWS_DATA = archive[pick];
  }
})();
"""

    js_content = (
        f"// 자동 생성된 월간 5종 데일리 미션 ({range_label} · {DIFFICULTY})\n"
        f"window.DAILY_NEWS_ARCHIVE = {json.dumps(pruned, ensure_ascii=False, indent=2)};\n\n"
        f"{selector_iife}"
    )

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=os.path.dirname(OUTPUT_PATH), delete=False) as f:
            temp_path = f.name
            f.write(js_content)
        os.chmod(temp_path, 0o644)
        os.replace(temp_path, OUTPUT_PATH)
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


# ───────────────────────── 기사 / 역사 자료 수집 ─────────────────────────

def build_rss_feeds():
    today_idx = datetime.datetime.now(KOREA_TIME).date().toordinal() % len(TREND_SCIENCE_QUERIES)
    rotated = TREND_SCIENCE_QUERIES[today_idx:] + TREND_SCIENCE_QUERIES[:today_idx]
    feeds = []
    for q in rotated:
        url = (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(f"({q}) when:7d")
            + "&hl=ko&gl=KR&ceid=KR:ko"
        )
        feeds.append(("최신 과학·트렌드 뉴스", url))
    feeds.append(("연합뉴스 생활·문화", "https://www.yna.co.kr/rss/culture.xml"))
    return feeds


def fetch_latest_article(max_age_days: int = 7):
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    banned = [
        "사망", "살인", "폭행", "체포", "구속", "전쟁", "화재", "추락",
        "논란", "비리", "주식", "주가", "대출", "실적", "매출", "영업이익",
        "부고", "인사", "정치", "국회", "대통령", "검찰", "경찰", "사고",
    ]
    today = datetime.datetime.now(KOREA_TIME).date()
    cutoff = today - datetime.timedelta(days=max_age_days)

    for source_name, url in build_rss_feeds():
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=8) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            items = root.findall(".//item")[:15]

            recent_candidates = []
            for item in items:
                title = strip_html(item.findtext("title", ""))
                desc = strip_html(item.findtext("description", ""))
                if len(title) < 8 or any(b in title or b in desc for b in banned):
                    continue
                try:
                    pub_date = parsedate_to_datetime(item.findtext("pubDate", "")).astimezone(KOREA_TIME).date()
                except (TypeError, ValueError, OverflowError):
                    continue
                if pub_date < cutoff:
                    continue
                article_url = (item.findtext("link") or "").strip()
                if urllib.parse.urlparse(article_url).scheme not in ("https", "http"):
                    continue
                recent_candidates.append((pub_date, title, desc[:600], {
                    "publisher": source_name,
                    "date": pub_date.isoformat(),
                    "url": article_url,
                }))

            if recent_candidates:
                recent_candidates.sort(key=lambda x: x[0], reverse=True)
                _, title, desc, article = random.choice(recent_candidates[:3])
                return source_name, title, desc, article
        except Exception as e:
            log(f"[안내] {source_name} RSS 건너뜀: {e}")
    return None, None, None, None


def fetch_history_candidates(target_date: datetime.date, limit: int = 8):
    """위키백과 '오늘의 역사(On this day)' 후보를 가져온다. 실패하면 빈 리스트."""
    url = (
        "https://api.wikimedia.org/feed/v1/wikipedia/ko/onthisday/events/"
        f"{target_date.month:02d}/{target_date.day:02d}"
    )
    skip = ["학살", "살해", "암살", "테러", "자살", "폭격", "처형", "강간", "사망자", "참사"]
    try:
        req = urllib.request.Request(
            url, headers={"User-Agent": "SeojinStudyNote/1.0 (personal study project)"}
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        cands = []
        for ev in data.get("events", []):
            text = strip_html(ev.get("text", ""))
            year = ev.get("year")
            if not text or not year or len(text) > 140:
                continue
            if any(k in text for k in skip):
                continue
            cands.append(f"{year}년: {text}")
        random.shuffle(cands)
        return cands[:limit]
    except Exception:
        return []


# ───────────────────────── 모델 탐색 / 호출 ─────────────────────────

def score_model_name(name: str):
    lower = name.lower().replace("models/", "")
    if lower in FAST_MODEL_PRIORITY:
        rank = FAST_MODEL_PRIORITY.index(lower)
        return (1000 - rank, 1, 0, 0)

    m = re.search(r"gemini-(\d+)(?:\.(\d+))?", lower)
    major = int(m.group(1)) if m else 0
    minor = int(m.group(2)) if (m and m.group(2)) else 0

    if "helium" in lower:
        tier_score = 7
    elif "hydrogen" in lower:
        tier_score = 6
    elif "flash" in lower and "lite" not in lower:
        tier_score = 5
    elif "neon" in lower:
        tier_score = 4
    elif "pro" in lower or "carbon" in lower:
        tier_score = 3
    elif "lite" in lower:
        tier_score = 2
    else:
        tier_score = 1

    is_stable = 0 if ("preview" in lower or "exp" in lower) else 1
    return (major * 10 + tier_score, minor, is_stable, 0)


def discover_available_models(api_key: str):
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}&pageSize=100"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        skip_keywords = ["embedding", "imagen", "veo", "lyria", "tts", "audio", "aqa", "-image", "robotics", "computer-use", "omni"]
        candidates = []
        for item in data.get("models", []):
            methods = item.get("supportedGenerationMethods", [])
            if "generateContent" not in methods:
                continue
            raw_name = item.get("name", "")
            model_id = raw_name.replace("models/", "").strip()
            lower = model_id.lower()
            if not lower.startswith("gemini-"):
                continue
            if any(k in lower for k in skip_keywords):
                continue
            candidates.append(model_id)

        if candidates:
            candidates.sort(key=score_model_name, reverse=True)
            log(f"🔎 탐색된 우선 모델(상위 5개): {', '.join(candidates[:5])}")
            return candidates
    except Exception as e:
        log(f"[안내] 모델 목록 자동 조회 실패({e}) — 예비 목록으로 시도합니다.")

    return FALLBACK_MODELS


def parse_json_object_safe(raw_text: str):
    """모델 응답에서 마크다운 코드블록·불필요한 앞뒤 문구를 제거하고 JSON 객체를 안전하게 추출한다."""
    text = str(raw_text or "").strip()
    if not text:
        raise ValueError("모델 응답 텍스트가 비어 있습니다.")
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.I).strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # 앞뒤 설명 문구가 섞인 경우 첫 '{'부터 JSONDecoder.raw_decode로 추출
    decoder = json.JSONDecoder()
    pos = text.find("{")
    while pos != -1:
        try:
            obj, _ = decoder.raw_decode(text, pos)
            if isinstance(obj, dict):
                return obj
        except json.JSONDecodeError:
            pass
        pos = text.find("{", pos + 1)
    raise ValueError(f"유효한 JSON 객체를 찾지 못했습니다: {text[:160]!r}")


def gemini_request_json(api_key: str, model_name: str, prompt: str, temperature: float = 0.4, timeout: int = REQUEST_TIMEOUT):
    """지정한 모델로 1회 호출하고 응답 상태(안전 차단/절단)를 확인한 뒤 JSON(dict)으로 파싱한다."""
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": temperature,
            "responseMimeType": "application/json",
        },
    }
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        res_json = json.loads(resp.read().decode("utf-8"))

    if not isinstance(res_json, dict):
        raise ValueError("API 응답 형식이 JSON 객체가 아닙니다.")

    prompt_fb = res_json.get("promptFeedback") or {}
    if prompt_fb.get("blockReason"):
        raise ValueError(f"프롬프트 차단됨({prompt_fb.get('blockReason')})")

    candidates = res_json.get("candidates")
    if not isinstance(candidates, list) or not candidates:
        raise ValueError("응답 candidates가 비어 있습니다.")

    cand = candidates[0] or {}
    finish_reason = cand.get("finishReason", "")
    parts = (cand.get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if not text:
        raise ValueError(f"응답 본문 비어 있음(finishReason={finish_reason or 'UNKNOWN'})")
    if finish_reason == "MAX_TOKENS":
        raise ValueError("응답 토큰 상한으로 JSON이 중간 절단됨(MAX_TOKENS)")

    return parse_json_object_safe(text)


def _compute_retry_wait(err: urllib.error.HTTPError, retry_idx: int) -> float:
    """Retry-After 헤더가 있으면 존중하고, 없으면 지수 백오프 + 지터를 계산한다."""
    try:
        ra = err.headers.get("Retry-After") if err.headers else None
        if ra:
            val = float(ra.strip())
            if 0 < val <= 60:
                return val + random.uniform(0.3, 1.2)
    except Exception:
        pass
    base = 3.0 * (2 ** retry_idx)  # 3s, 6s, 12s
    return min(25.0, base + random.uniform(0.4, 1.8))


DEAD_MODELS = set()


def call_with_model_fallback(api_key: str, models, prompt: str, check=None, temperature: float = 0.4):
    """models를 순서대로 시도. 429/503은 지수 백오프 재시도 후 다음 모델로, 404만 DEAD_MODELS 등록."""
    last_err = None
    for model_name in models:
        with MODEL_LOCK:
            if model_name in DEAD_MODELS:
                continue

        for r_idx in range(TRANSIENT_RETRIES_PER_MODEL + 1):
            try:
                parsed = gemini_request_json(api_key, model_name, prompt, temperature, timeout=REQUEST_TIMEOUT)
                if check:
                    check(parsed)
                return parsed, model_name
            except urllib.error.HTTPError as e:
                body = ""
                try:
                    body = e.read().decode("utf-8", errors="ignore")
                except Exception:
                    pass
                last_err = f"HTTP {e.code}: {body[:200]}"

                if e.code == 404:
                    with MODEL_LOCK:
                        DEAD_MODELS.add(model_name)
                    log(f"[안내] {model_name} 미지원(HTTP 404) — 제외 후 다음 모델 시도...")
                    break

                if e.code in TRANSIENT_HTTP_CODES and r_idx < TRANSIENT_RETRIES_PER_MODEL:
                    wait_s = _compute_retry_wait(e, r_idx)
                    log(f"[안내] {model_name} 일시 지연(HTTP {e.code}) — {wait_s:.1f}초 대기 후 재시도({r_idx + 1}/{TRANSIENT_RETRIES_PER_MODEL})...")
                    time.sleep(wait_s)
                    continue

                log(f"[안내] {model_name} 실패 (HTTP {e.code}) — 다음 모델 시도...")
                break
            except Exception as e:
                last_err = str(e)
                is_net_err = isinstance(e, (TimeoutError, urllib.error.URLError)) or "timed out" in str(e).lower()
                if is_net_err and r_idx < 1:
                    wait_s = 3.0 + random.uniform(0.5, 1.5)
                    log(f"[안내] {model_name} 네트워크/타임아웃({e}) — {wait_s:.1f}초 후 1회 재시도...")
                    time.sleep(wait_s)
                    continue
                log(f"[안내] {model_name} 오류: {e}")
                break

    raise RuntimeError(f"사용 가능한 Gemini 모델 호출에 실패했습니다. 마지막 오류: {last_err}")


# ───────────────────────── 프롬프트 ─────────────────────────

SCHEMA_TEMPLATE = """{
  "date": "__DATE__",
  "source": "__SRC__ (__DIFF__)",
  "usesArticle": false,
  "title": "오늘의 신문 짧은 제목",
  "passage": "오늘의 주제(과학·사회·경제·문화 등) 기사 본문",
  "questions": [
    {"id": "dnews___DATE___1", "step": "1/3 · 어휘", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "passage 안에 그대로 있는 근거 문구", "explain": "해설"},
    {"id": "dnews___DATE___2", "step": "2/3 · 사실", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"},
    {"id": "dnews___DATE___3", "step": "3/3 · 추론", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"}
  ],
  "extras": {
    "math": {
      "title": "오늘의 사고력 수학",
      "questions": [
        {"id": "dmath___DATE___1", "step": "1/2 · 규칙·퍼즐", "question": "질문", "subBox": "문제 보기나 수열", "calc": "정답을 구하는 계산식 (예: 15+4)", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "explain": "풀이 해설"},
        {"id": "dmath___DATE___2", "step": "2/2 · 문장제(도전)", "question": "질문", "subBox": "짧은 상황 설명", "calc": "정답을 구하는 계산식 (예: 42-5*7)", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "explain": "풀이 해설"}
      ]
    },
    "history": {
      "title": "__MD__ 오늘의 역사 제목",
      "passage": "역사 사건 설명 3~4문장",
      "questions": [
        {"id": "dhist___DATE___1", "step": "1/2 · 사실", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"},
        {"id": "dhist___DATE___2", "step": "2/2 · 의의", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"}
      ]
    },
    "hanja": {
      "title": "오늘의 신문 속 핵심 한자어",
      "questions": [
        {"id": "dhanja___DATE___1", "step": "1/2 · 신문 한자어", "targetWord": "한자어", "targetChar": "字", "highlight": "漢字語", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "explain": "한자 글자별 훈음 해설"},
        {"id": "dhanja___DATE___2", "step": "2/2 · 신문 한자어", "targetWord": "한자어", "targetChar": "字", "highlight": "漢字語", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "explain": "한자 글자별 훈음 해설"}
      ]
    },
    "world": {
      "title": "🌍 오늘의 세계 탐험: __COUNTRY__",
      "country": "__COUNTRY__",
      "passage": "__COUNTRY__의 위치·수도·음식·문화 상식 4~5문장",
      "questions": [
        {"id": "dworld___DATE___1", "step": "1/2 · 수도·지리", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"},
        {"id": "dworld___DATE___2", "step": "2/2 · 위치·추론", "question": "질문", "choices": ["정답","오답1","오답2","오답3"], "answer": 0, "evidence": "근거문구", "explain": "해설"}
      ]
    }
  }
}"""


def build_prompt(ctx: dict, feedback: str = "") -> str:
    today = ctx["today"]
    today_str = today.strftime("%Y-%m-%d")
    month_day_ko = f"{today.month}월 {today.day}일"
    prof = DIFFICULTY_PROFILES.get(DIFFICULTY, DIFFICULTY_PROFILES["심화"])
    country = ctx["country"]

    if ctx["history_candidates"]:
        cand_lines = "\n".join(f"  - {c}" for c in ctx["history_candidates"])
        history_rule = (
            f"- 아래는 위키백과에 실린 '{month_day_ko}'의 실제 사건 후보야. 이 중 초등학생이 이해하기 좋은 1건만 골라,\n"
            "  **후보 문장에 있는 연도·인물·사실만** 사용해 3~4문장(passage)으로 쉽게 풀어 써 줘.\n"
            "  후보에 없는 연도, 숫자, 인물, 세부 사실은 절대 지어내지 마!\n"
            f"{cand_lines}"
        )
    else:
        history_rule = (
            f"- 실제로 '{month_day_ko}'에 일어난 한국사 또는 세계사 사건 중 **확실히 아는 것** 1가지만 골라 3~4문장(passage)으로 설명해 줘.\n"
            "  확실하지 않은 연도·숫자·인물은 쓰지 말고, 사건이 딱 맞지 않으면 대표적인 역사 사건으로 대체해도 돼."
        )

    if ctx.get("article"):
        article_line = f"- 기사 소재(참고용 도입 소재): [{ctx['source_name']}] {ctx['raw_title']} / {ctx['raw_desc']}\n  * 기사 소재가 오늘의 주제와 자연스럽게 이어지면 도입부에 쓰고, 억지스러우면 기사는 무시하고 주제 중심으로 써(이 경우 usesArticle: false)."
    else:
        article_line = "- 별도 외부 기사 없이, 아래 '오늘의 핵심 주제'를 중심으로 어린이 신문 칼럼처럼 흥미롭고 구체적으로 작성해 줘(usesArticle: false)."

    feedback_block = ""
    if feedback:
        feedback_block = (
            "\n[이전 시도에서 지적된 문제 — 이번에는 반드시 고쳐서 다시 만들어 줘]\n" + feedback + "\n"
        )

    schema = (
        SCHEMA_TEMPLATE.replace("__DATE__", today_str)
        .replace("__SRC__", ctx["source_name"])
        .replace("__DIFF__", DIFFICULTY)
        .replace("__MD__", month_day_ko)
        .replace("__COUNTRY__", country)
    )

    template = json.loads(schema)
    for section, question, _ in iter_all_questions(template):
        question["concept"] = "구체적인 학습 개념"
        if section == "math":
            question["hints"] = ["첫 단서", "한 단계 더 구체적인 단서"]
            question["reviewVariant"] = {
                "question": "다른 상황의 변형 문제", "choices": ["정답", "오답1", "오답2", "오답3"],
                "answer": 0, "explain": "풀이와 검산", "calc": "검산식", "subBox": "필요한 조건"
            }
    schema = json.dumps(template, ensure_ascii=False, indent=2)

    prompt = f"""
너는 {prof["grade"]} 융합 교육 전문가야. 아이의 '공부 실력'이 실제로 느는 문제를 만들어야 해.
오늘({today_str}, {month_day_ko})의 5가지 데일리 학습 미션을 아래 JSON 형식 하나로만 만들어 줘.

[★ 모든 문제 공통 품질 규칙 — 가장 중요]
1. 보기 4개 중 정답은 정확히 1개. 나머지 3개는 아래 서로 다른 유형의 '그럴듯한 오답'으로 만들어:
   (가) 본문의 다른 정보를 섞어 헷갈리게 한 것  (나) 반대 개념이나 흔한 오개념
   (다) 비슷해 보이지만 한 군데가 틀린 것(원리·숫자·글자)
2. 금지: 읽지 않아도 소거되는 터무니없는 보기(예: "게임만 하려고", "집에서 쉬게 하려고", 전혀 다른 나라의 수도·유명 건축물).
3. 4개 보기의 길이·말투·형식을 비슷하게 맞춰서 길이만 보고 정답을 찍을 수 없게 해. "위 모두", "①②", "1번" 같은 표현 금지.
4. 정답은 항상 choices의 첫 번째(answer: 0)에 넣어 줘. (보기 순서는 프로그램이 섞어 줄 거야.)
5. explain은 정답 이유 + 흔한 오답이 틀린 이유를 한 줄 덧붙여 줘. explain에 '몇 번'이라는 표현은 쓰지 마.
6. {prof["quiz_rule"]}

[1. 오늘의 어린이 신문]
- 분야: {ctx["category"]}
- 오늘의 핵심 주제: {ctx["concept"]}
{article_line}
- 작성 규칙:
  * passage는 {prof["length"]}로, 위 '오늘의 핵심 주제'의 **원리·이유·배경**을 구체적으로 설명해 줘. 뜬구름 잡는 일반론 금지.
  * 반드시 passage 안에 실제 낱말·숫자·구체적 사례가 들어가야 하고, 문제는 그 내용을 읽어야만 풀리게 해.
  * questions 3문제: 1번(어휘: 본문 문맥으로 뜻을 추측해야 하는 낱말, 너무 쉬운 낱말 금지), 2번(사실: 본문 세부 내용을 정확히 읽었는지), 3번(추론: 본문에 없는 새 상황에 원리·개념 적용).
  * 각 문제에 evidence 포함: passage 안에 **글자 하나 바뀌지 않고 그대로 있는** 한 문장(또는 구절).

[2. 오늘의 사고력 수학 (extras.math)]
- 오늘의 단원: {ctx["math_focus"]}
- 1번은 규칙·수 퍼즐(기본~응용), 2번은 **두 단계 이상**을 거쳐야 하는 도전 문장제.
- 구구단 단순 한 번 계산 금지. 풀이 과정을 생각해야 하는 문제로.
- 정답은 반드시 '숫자 하나(+단위 한 개)'로 떨어지게 해 (예: "19", "7장", "35분"). "2시간 30분" 같은 복합 표기는 분 단위 등으로 바꿔.
- 보기 4개는 서로 다른 값이어야 하고, 오답은 '계산 실수'(더할 것을 뺌, 한 단계만 계산함, 자리값 실수)로 나올 법한 값으로 만들어 줘.
- calc 필드에 정답을 구하는 계산식을 파이썬 연산자(+ - * / %)로 적어 줘 (예: "42-5*7"). calc 계산 결과와 정답 보기(choices[answer])의 숫자가 반드시 똑같아야 해!

[3. 오늘의 역사 (extras.history)]
{history_rule}
- 2문제: 1번은 사건의 사실(누가·언제·무엇), 2번은 '그 결과 무엇이 달라졌나/왜 중요한가'(인과·의의).

[4. 오늘의 신문 한자어 (extras.hanja)]
- 위 '오늘의 어린이 신문' passage 속에 **실제로 등장하는** 핵심 한자어 2개를 뽑아 각각 1문제씩 출제. highlight에는 그 한자어(漢字)를 넣어.
- 1번: 한자 한 글자의 훈음을 묻되, **모양이나 소리가 비슷한 다른 글자**를 오답으로 써 (예: 未·末·米·美, 新·神·身).
- 2번: 같은 한자가 들어간 **다른 낱말**을 고르거나(예: '신(新)'이 들어간 낱말), 한자어의 정확한 뜻을 고르게 해. 오답은 글자 구성이 비슷한 그럴듯한 설명으로. 단, 특정 글자/음절을 찾는 문제라면 오답 보기에 해당 글자/음절이 섞여 정답이 여러 개가 되지 않도록 주의해.

[5. 오늘의 세계 탐험 (extras.world)]
- 오늘의 탐험 국가: '{country}'
- passage 4~5문장에 대륙·이웃 나라/바다 같은 '위치', 수도, 대표 음식, 상징적 자연·문화를 모두 담아 줘. 확실히 아는 사실만!
- 1번(수도·지리): 오답은 그 나라의 '유명하지만 수도가 아닌 도시'나 '이웃 나라의 수도'로 만들어 헷갈리게 해.
- 2번(위치·추론): 지도나 지구본을 떠올려야 풀리는 문제(어느 대륙/어느 바다와 닿는지, 이웃 나라, 한국과의 계절·시차 차이 등).

[추가 필수 필드]
- 최상위 usesArticle은 기사 내용을 실제 사용했으면 true, 주제 칼럼으로 썼으면 false. 출처 링크를 생성하지 마.
- 모든 문제에 아이가 다음 날 기억할 구체적인 학습 개념 concept을 적어.
- 신문 3번 evidence는 문장 하나 안에서 정확하게 복사해. 세계 2번이 본문 위치 확인이라면 step을 위치 찾기로 적어.
- 수학 두 문제 각각 hints에 답을 공개하지 않는 두 단계 힌트를 담아. reviewVariant 객체에 같은 개념을 다른 수나 상황으로 푸는 question, choices, answer, explain, calc, subBox를 작성해. 변형은 독립적으로 풀 수 있게 설명해.
- 한자 문제마다 targetWord(지문에 나온 한글 낱말), highlight(그 낱말의 한자 표기), targetChar(강조할 한 글자)를 적어. 질문에는 정확한 highlight를 그대로 넣어.
[공통 형식]
- 모든 문제는 choices 4개, answer 0~3 정수, 친절한 explain 포함.
- 반드시 아래 순수 JSON만 출력 (마크다운 코드블록 금지):
{schema}
{feedback_block}
""".strip()
    return prompt


# ───────────────────────── 검증 · 후처리 ─────────────────────────

_ALLOWED_BIN = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
}


def _eval_node(node):
    if isinstance(node, ast.Expression):
        return _eval_node(node.body)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in _ALLOWED_BIN:
        return _ALLOWED_BIN[type(node.op)](_eval_node(node.left), _eval_node(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in (ast.UAdd, ast.USub):
        v = _eval_node(node.operand)
        return v if isinstance(node.op, ast.UAdd) else -v
    raise ValueError("허용되지 않는 계산식")


def safe_eval(expr: str) -> float:
    expr = str(expr).strip()
    if not expr or len(expr) > 120:
        raise ValueError("계산식이 비었거나 너무 김")
    expr = (
        expr.replace("×", "*").replace("÷", "/").replace("−", "-")
        .replace(",", "").replace("^", "**")
    )
    return _eval_node(ast.parse(expr, mode="eval"))


def extract_number(text: str):
    m = re.search(r"-?\d+(?:\.\d+)?", str(text).replace(",", ""))
    return float(m.group()) if m else None


def _format_number(val: float) -> str:
    if abs(val - round(val)) < 1e-9:
        return str(int(round(val)))
    return f"{val:g}"


def _replace_choice_number(choice_text: str, target_val: float) -> str:
    num_str = _format_number(target_val)
    raw = str(choice_text).strip()
    if re.search(r"-?\d+(?:\.\d+)?", raw.replace(",", "")):
        return re.sub(r"-?\d+(?:,\d{3})*(?:\.\d+)?", num_str, raw, count=1)
    return f"{num_str}{raw}"


def sync_math_answers(parsed: dict):
    """calc 식이 유효할 때 정답 보기 및 reviewVariant 정답을 calc 계산값과 일치시킨다."""
    ex = parsed.get("extras", {})
    math_sec = ex.get("math", {})
    for q in math_sec.get("questions", []):
        if not isinstance(q, dict):
            continue
        calc = q.get("calc")
        choices = q.get("choices")
        ans = q.get("answer")
        if calc and isinstance(choices, list) and len(choices) == 4 and isinstance(ans, int) and 0 <= ans < 4:
            try:
                val = safe_eval(calc)
                if val >= 0:
                    cur_num = extract_number(choices[ans])
                    if cur_num is None or abs(cur_num - val) > 1e-9:
                        new_ans_text = _replace_choice_number(choices[ans], val)
                        other_nums = [extract_number(c) for idx, c in enumerate(choices) if idx != ans]
                        if all(n is None or abs(n - val) > 1e-9 for n in other_nums):
                            q["choices"][ans] = new_ans_text
            except Exception:
                pass

        v = q.get("reviewVariant")
        if isinstance(v, dict) and v.get("calc"):
            v_choices = v.get("choices")
            v_ans = v.get("answer")
            if isinstance(v_choices, list) and len(v_choices) == 4 and isinstance(v_ans, int) and 0 <= v_ans < 4:
                try:
                    v_val = safe_eval(v["calc"])
                    if v_val >= 0:
                        cur_v_num = extract_number(v_choices[v_ans])
                        if cur_v_num is None or abs(cur_v_num - v_val) > 1e-9:
                            new_v_text = _replace_choice_number(v_choices[v_ans], v_val)
                            other_v_nums = [extract_number(c) for idx, c in enumerate(v_choices) if idx != v_ans]
                            if all(n is None or abs(n - v_val) > 1e-9 for n in other_v_nums):
                                v["choices"][v_ans] = new_v_text
                except Exception:
                    pass


def iter_all_questions(parsed: dict):
    """(섹션이름, 문제dict, 근거로 쓸 passage) 를 돌려준다."""
    for q in parsed.get("questions", []):
        yield "news", q, parsed.get("passage", "")
    ex = parsed.get("extras", {})
    for key in ("math", "history", "hanja", "world"):
        sec = ex.get(key, {})
        for q in sec.get("questions", []):
            yield key, q, sec.get("passage", "")


def structure_check(parsed: dict):
    """치명적 구조 오류면 ValueError (다음 모델로 넘어감)."""
    if not isinstance(parsed, dict) or not isinstance(parsed.get("questions"), list) or len(parsed["questions"]) != 3:
        raise ValueError("신문 문제 개수가 3개가 아닙니다.")
    if not isinstance(parsed.get("passage"), str) or not parsed["passage"].strip():
        raise ValueError("신문 passage가 비어 있습니다.")
    extras = parsed.get("extras", {})
    for key in ("math", "history", "hanja", "world"):
        qs = extras.get(key, {}).get("questions")
        if not isinstance(qs, list) or len(qs) != 2:
            raise ValueError(f"extras.{key} 문제가 2개가 아닙니다.")
    for _, q, _ in iter_all_questions(parsed):
        if not isinstance(q, dict):
            raise ValueError("문항은 객체여야 합니다.")
    for key in ("history", "world"):
        if not isinstance(extras[key].get("passage"), str) or not extras[key]["passage"].strip():
            raise ValueError(f"extras.{key}.passage가 비어 있습니다.")


POSITION_WORDS = re.compile(r"위\s*(의)?\s*모두|모두\s*정답|[①②③④]|\d\s*번\s*(보기|이|과|이랑|이?가)?\s*(정답|맞)")


def validate(parsed: dict):
    """(hard_errors, soft_errors) 를 돌려준다. hard가 있으면 저장하면 안 되는 문제."""
    sync_math_answers(parsed)
    hard, soft = [], []
    for sec, q, passage in iter_all_questions(parsed):
        qid = q.get("id", f"{sec}?")
        if not isinstance(q.get("concept"), str) or not q["concept"].strip():
            hard.append(f"[{qid}] concept 누락")
        if not isinstance(q.get("explain"), str) or not q["explain"].strip():
            hard.append(f"[{qid}] 해설 누락")
        choices = q.get("choices")
        ans = q.get("answer")
        if not str(q.get("question", "")).strip():
            hard.append(f"[{qid}] question이 비어 있음")
            continue
        if not (isinstance(choices, list) and len(choices) == 4 and all(isinstance(c, str) and c.strip() for c in choices)):
            hard.append(f"[{qid}] choices는 비어 있지 않은 문자열 4개여야 함")
            continue
        if len({c.strip() for c in choices}) != 4:
            hard.append(f"[{qid}] 보기에 중복이 있음")
            continue
        if not (isinstance(ans, int) and not isinstance(ans, bool) and 0 <= ans <= 3):
            hard.append(f"[{qid}] answer는 0~3 정수여야 함")
            continue

        if any(POSITION_WORDS.search(c) for c in choices) or POSITION_WORDS.search(str(q.get("explain", ""))):
            soft.append(f"[{qid}] '위 모두/①/n번' 같은 위치 의존 표현 금지")

        ev = q.get("evidence")
        if sec in ("news", "history", "world"):
            norm_p = re.sub(r"\s+", " ", str(passage or "")).strip()
            norm_ev = re.sub(r"\s+", " ", str(ev or "")).strip().strip(".!?\"'")
            if not norm_ev or norm_ev not in norm_p:
                soft.append(f"[{qid}] evidence가 passage 안에 '그대로' 존재하지 않음 (passage 문장을 한 글자도 바꾸지 말고 복사해야 함)")

        if sec == "math":
            calc = q.get("calc")
            try:
                value = safe_eval(calc)
            except Exception as e:
                hard.append(f"[{qid}] calc 식을 계산할 수 없음({calc!r}): {e}")
                continue
            nums = [extract_number(c) for c in choices]
            if nums[ans] is None:
                hard.append(f"[{qid}] 정답 보기에 숫자가 없음 — 정답은 숫자(+단위)로 써야 함")
                continue
            if abs(nums[ans] - value) > 1e-9:
                hard.append(f"[{qid}] 정답 불일치: calc={calc!r} 결과 {value:g}, 그런데 정답 보기는 {choices[ans]!r}")
                continue
            same = [i for i, n in enumerate(nums) if n is not None and abs(n - value) <= 1e-9]
            if len(same) != 1:
                hard.append(f"[{qid}] 정답과 같은 값의 보기가 {len(same)}개 — 정답은 정확히 1개여야 함")

        if sec == "hanja":
            word, glyphs, char = q.get("targetWord"), q.get("highlight"), q.get("targetChar")
            if not (isinstance(word, str) and word and word in parsed["passage"]
                    and isinstance(glyphs, str) and re.fullmatch(r"[一-鿿]+", glyphs)
                    and glyphs in q["question"] and isinstance(char, str) and len(char) == 1 and char in glyphs):
                hard.append(f"[{qid}] 대상 낱말·한자·질문 불일치")
            if not re.search(r"[一-鿿]", str(q.get("highlight", ""))):
                hard.append(f"[{qid}] highlight에 한자가 없음")
    for q in parsed["extras"]["math"]["questions"]:
        hints = q.get("hints")
        if not isinstance(hints, list) or len(hints) != 2 or not all(isinstance(h, str) and h.strip() for h in hints):
            hard.append("수학에는 두 단계 힌트가 필요합니다.")
        v = q.get("reviewVariant")
        try:
            options = v["choices"]
            answer = v["answer"]
            value = safe_eval(v["calc"])
            if (not all(isinstance(v[k], str) and v[k].strip() for k in ("question", "explain"))
                    or v["question"] == q["question"] or type(answer) is not int or not 0 <= answer < 4
                    or not isinstance(options, list) or len(options) != 4
                    or not all(isinstance(o, str) and o.strip() for o in options)
                    or len(set(options)) != 4 or extract_number(options[answer]) != value
                    or sum(extract_number(o) == value for o in options) != 1):
                raise ValueError()
        except (ValueError, TypeError, KeyError, ArithmeticError, SyntaxError):
            hard.append("수학 변형 문항의 질문·정답·계산식을 확인하세요.")
    inference = parsed["questions"][2].get("evidence")
    if not isinstance(inference, str) or not any(inference in sentence for sentence in re.findall(r"[^.!?]+[.!?]*", parsed["passage"])):
        hard.append("추론의 근거는 한 문장 안에서 선택해야 합니다.")
    return hard, soft


def review_with_gemini(api_key: str, model_name: str, parsed: dict, models=None):
    """Gemini에게 '출제 검수'를 시킨다. 429/503 발생 시 백오프 및 예비 모델로 자동 폴백."""
    if not USE_REVIEW_PASS:
        raise RuntimeError("2차 검수를 활성화해야 발행할 수 있습니다.")
    compact = json.loads(json.dumps(parsed, ensure_ascii=False))
    review_prompt = f"""
너는 초등학교 2~3학년 문제집의 '치명적 오류'만 잡아내는 실무 검수자야. 아래 JSON의 원문항과 수학 reviewVariant를 확인해 줘.
각 문제는 choices[answer]가 정답이야. **실제 정답 오류나 명백한 사실 오류만** 지적하고, 문체·표현 취향·오답이 조금 쉽다는 식의 사소한 지적은 절대 하지 마!
지적 대상(아래 3가지에 해당할 때만):
1) 정답이 명백히 틀림 또는 복수 정답 (수학 계산 오류, 틀린 한자 훈음, 틀린 수도·역사 연도·인물)
2) 지문(passage) 내용과 문제·정답·해설이 정면으로 모순됨
3) 힌트가 정답 숫자를 그대로 써 버렸거나, 한자 표기(highlight)가 완전히 틀림
치명적 오류가 없으면 반드시 빈 배열({{"issues": []}})을 돌려줘.
반드시 아래 JSON만 출력:
{{"issues": [{{"id": "문제 id", "problem": "치명적 오류 한 줄", "fix": "수정 방법 한 줄"}}]}}

[검수 대상]
{json.dumps(compact, ensure_ascii=False)}
""".strip()

    def _review_check(obj):
        if not isinstance(obj, dict) or not isinstance(obj.get("issues"), list):
            raise ValueError("검수 결과 형식 오류(issues 리스트 누락)")

    review_models = [model_name]
    if models:
        review_models.extend([m for m in models if m != model_name])
    try:
        res, _ = call_with_model_fallback(
            api_key, review_models[:4], review_prompt, check=_review_check, temperature=0.1
        )
        out = []
        for it in res["issues"][:10]:
            if isinstance(it, dict):
                out.append(f"[{it.get('id', '?')}] (검수) {it.get('problem', '')} → {it.get('fix', '')}")
        return out
    except Exception as e:
        raise RuntimeError(f"2차 검수 미완료({e})") from e


def balance_and_shuffle_choices(parsed: dict, rng=None):
    """모든 문제의 정답 위치(0~3)를 고르게 분배하며 보기를 섞는다. calc 필드는 제거."""
    rng = rng or random
    qs = [q for _, q, _ in iter_all_questions(parsed)]
    n = len(qs)
    targets = list(range(4)) * (n // 4 + 1)
    rng.shuffle(targets)
    targets = targets[:n]
    for q, t in zip(qs, targets):
        correct = q["choices"][q["answer"]]
        others = [c for i, c in enumerate(q["choices"]) if i != q["answer"]]
        rng.shuffle(others)
        q["choices"] = others[:t] + [correct] + others[t:]
        q["answer"] = t
        q.pop("calc", None)
        if q.get("reviewVariant"):
            q["reviewVariant"].pop("calc", None)
    return parsed


# ───────────────────────── 생성 파이프라인 ─────────────────────────

def call_gemini_generate(api_key: str, models, ctx: dict):
    feedback = ""

    for attempt in range(1, MAX_ATTEMPTS + 1):
        prompt = build_prompt(ctx, feedback)
        parsed, model_name = call_with_model_fallback(api_key, models, prompt, check=structure_check)
        hard, soft = validate(parsed)
        if parsed.get("date") != ctx["today"].isoformat() or type(parsed.get("usesArticle")) is not bool:
            hard.append("발행일 또는 usesArticle 오류")
        if parsed.get("usesArticle") and not ctx.get("article"):
            hard.append("기사 원문 정보가 없으므로 usesArticle은 false로 작성하세요.")
        try:
            review = review_with_gemini(api_key, model_name, parsed, models=models) if not hard else []
        except RuntimeError as exc:
            review = [str(exc)]
        problems = hard + soft + review
        log(f"   🧪 시도 {attempt}/{MAX_ATTEMPTS} [{model_name}] — 치명 {len(hard)} · 경고 {len(soft)} · 검수 {len(review)}")

        if not problems:
            return parsed, model_name
        if attempt >= MAX_ATTEMPTS - 1 and not hard and not review:
            log(f"   ✅ 치명 오류·2차 검수 통과(경미 경고 {len(soft)}건 무시) — 확정 저장")
            return parsed, model_name

        for p in problems[:8]:
            log(f"      · {p}")
        feedback = "\n".join(f"- {p}" for p in problems[:10])

    raise RuntimeError("검수를 통과한 결과를 만들지 못했습니다.")


def build_day_context(target_date: datetime.date, today_kst: datetime.date, history: list) -> dict:
    week_no = target_date.isocalendar()[1]
    wd = target_date.weekday()
    category, topic = pick_non_repeating_topic(target_date, history)

    article = None
    source_name = f"오늘의 융합 읽기 · {category}"
    raw_title, raw_desc = "", ""
    if target_date == today_kst and category.split("·")[0] in ("과학", "기술", "환경", "지구", "우주"):
        src, title, desc, art = fetch_latest_article()
        if title and art:
            source_name, raw_title, raw_desc, article = src, title, desc, art

    math_opts = MATH_FOCUS[wd]
    return {
        "today": target_date,
        "category": category,
        "source_name": source_name,
        "raw_title": raw_title,
        "raw_desc": raw_desc,
        "article": article,
        "country": WORLD_COUNTRIES_POOL[target_date.toordinal() % len(WORLD_COUNTRIES_POOL)],
        "concept": topic,
        "math_focus": math_opts[week_no % len(math_opts)],
        "history_candidates": fetch_history_candidates(target_date),
    }


def generate_with_context(api_key: str, models, ctx: dict):
    target_date = ctx["today"]
    category = ctx["category"]
    topic = ctx["concept"]
    article = ctx["article"]

    log(f"📌 [{target_date.isoformat()}] [{category}] {topic} | 수학: {ctx['math_focus']} | 세계: {ctx['country']}")
    news_data, used_model = call_gemini_generate(api_key, models, ctx)
    used_art = news_data.pop("usesArticle", False)
    news_data["article"] = article if (used_art and article) else None
    news_data["source"] = "기사로 배우는 융합 읽기" if news_data["article"] else f"오늘의 융합 읽기 ({category})"
    news_data = balance_and_shuffle_choices(news_data)

    return news_data, category, topic, used_model


def generate_one_day(api_key: str, models, target_date: datetime.date, today_kst: datetime.date, history: list):
    ctx = build_day_context(target_date, today_kst, history)
    return generate_with_context(api_key, models, ctx)


def auto_git_push_daily_files(archive: dict) -> bool:
    """content/daily_news.js와 content/daily_news_history.json만 안전하게 커밋·푸시한다."""
    rel_targets = ["content/daily_news.js", "content/daily_news_history.json"]
    existing_targets = [p for p in rel_targets if os.path.exists(os.path.join(BASE_DIR, p))]
    if not existing_targets:
        log("[Git] 푸시할 데일리 파일이 없습니다.")
        return False

    def _run_git(cmd):
        return subprocess.run(
            cmd,
            cwd=BASE_DIR,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=45,
        )

    try:
        chk = _run_git(["git", "rev-parse", "--is-inside-work-tree"])
        if chk.returncode != 0:
            log("[Git] 현재 폴더는 Git 저장소가 아닙니다. (--git-push 건너뜀)")
            return False

        st = _run_git(["git", "status", "--porcelain", "--", *existing_targets])
        has_local_diff = bool(st.stdout.strip())

        if has_local_diff:
            add_res = _run_git(["git", "add", "--", *existing_targets])
            if add_res.returncode != 0:
                log(f"⚠️ [Git] git add 실패: {add_res.stderr.strip()}")
                return False

            keys = sorted(archive.keys())
            rng_txt = f"{keys[0]}~{keys[-1]} ({len(keys)}일)" if keys else "daily"
            msg = f"Auto-update daily_news ({rng_txt})"
            cm_res = _run_git(["git", "commit", "-m", msg])
            if cm_res.returncode != 0 and "nothing to commit" not in (cm_res.stdout + cm_res.stderr).lower():
                log(f"⚠️ [Git] git commit 실패: {(cm_res.stderr or cm_res.stdout).strip()}")
                return False
            log(f"📦 [Git] 커밋 완료: {msg}")
        else:
            ahead = _run_git(["git", "rev-list", "--count", "@{u}..HEAD"])
            ahead_cnt = int(ahead.stdout.strip()) if ahead.returncode == 0 and ahead.stdout.strip().isdigit() else 0
            if ahead_cnt == 0:
                log("ℹ️ [Git] 변경·미푸시 커밋 없음 — 푸시 건너뜀")
                return True
            log(f"📤 [Git] 미푸시 커밋 {ahead_cnt}건 감지 — 원격 동기화 진행")

        pull_res = _run_git(["git", "pull", "--rebase", "--autostash"])
        if pull_res.returncode != 0:
            log(f"⚠️ [Git] git pull --rebase 실패(충돌/인증 확인 필요): {(pull_res.stderr or pull_res.stdout).strip()[:240]}")
            return False

        push_res = _run_git(["git", "push"])
        if push_res.returncode != 0:
            log(f"⚠️ [Git] git push 실패: {(push_res.stderr or push_res.stdout).strip()[:240]}")
            return False

        log("🚀 [Git] GitHub 원격 푸시 완료!")
        return True
    except Exception as e:
        log(f"⚠️ [Git] 자동 푸시 중 오류: {e}")
        return False


def parse_args():
    parser = argparse.ArgumentParser(description="서진이 월간 롤링 배치 데일리 미션 생성기 (v9)")
    parser.add_argument("--days", type=int, default=DEFAULT_BATCH_DAYS, help=f"오늘(또는 --start)부터 확보할 일수 (기본: {DEFAULT_BATCH_DAYS}일)")
    parser.add_argument("--start", type=str, default="", help="시작 날짜 YYYY-MM-DD (기본: 오늘 KST)")
    parser.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help=f"동시 병렬 생성 수 (기본: {DEFAULT_WORKERS}일 동시 진행)")
    parser.add_argument("--min-buffer", type=int, default=0, help="오늘 포함 잔여 일수가 이 값 이상이면 생성 생략 (0이면 항상 --days치 끝까지 롤링 보충)")
    parser.add_argument("--force", action="store_true", help="이미 생성된 날짜도 다시 생성해 덮어쓰기")
    parser.add_argument("--git-push", action="store_true", help="완료 후 content/daily_news.js와 이력 파일만 Git 커밋·푸시 (환경변수 AUTO_GIT_PUSH=1 가능)")
    return parser.parse_args()


def main():
    args = parse_args()
    rotate_log_if_needed()
    log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    log("🌅 데일리 미션 롤링 배치 실행 시작 (v9)")

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        log("❌ 환경변수 GEMINI_API_KEY가 설정되어 있지 않습니다.")
        sys.exit(1)

    today_kst = datetime.datetime.now(KOREA_TIME).date()
    if args.start:
        try:
            start_date = datetime.date.fromisoformat(args.start)
        except ValueError:
            log(f"❌ --start 날짜 형식이 잘못되었습니다: {args.start} (예: 2026-12-26)")
            sys.exit(1)
    else:
        start_date = today_kst

    total_days = max(1, args.days)
    desired_end = start_date + datetime.timedelta(days=total_days - 1)
    target_dates = [start_date + datetime.timedelta(days=i) for i in range(total_days)]

    archive = load_existing_archive()
    history = load_topic_history()
    existing_keys = sorted(archive.keys())
    future_ready = sum(1 for d in target_dates if d.isoformat() in archive)

    if existing_keys:
        log(f"📚 기존 보유: {existing_keys[0]} ~ {existing_keys[-1]} ({len(existing_keys)}일 · 목표 구간 내 보유 {future_ready}/{total_days}일)")
    else:
        log("📚 기존 보유 데이터 없음 — 새로 생성합니다.")

    auto_push = args.git_push or os.environ.get("AUTO_GIT_PUSH", "").strip().lower() in ("1", "true", "yes", "on")

    if not args.force and args.min_buffer > 0 and future_ready >= args.min_buffer:
        log(f"✅ 잔여 보유({future_ready}일)가 최소 버퍼({args.min_buffer}일) 이상이므로 생성을 건너뜁니다.")
        if auto_push:
            auto_git_push_daily_files(archive)
        return

    models = discover_available_models(api_key)[:10]
    log(f"🚀 롤링 배치 목표: {start_date} ~ {desired_end} (총 {total_days}일 · 주제 풀 {len(DAILY_TOPIC_POOL)}개)")

    workers = max(1, min(6, args.workers))
    created_count = 0
    skipped_count = 0
    failed_items = []  # (idx, d, ctx)

    pending_tasks = []
    planning_history = list(history)
    for idx, d in enumerate(target_dates, 1):
        d_iso = d.isoformat()
        if not args.force and d_iso in archive:
            skipped_count += 1
            continue
        ctx = build_day_context(d, today_kst, planning_history)
        planning_history = [h for h in planning_history if h.get("date") != d_iso]
        planning_history.append({
            "date": d_iso,
            "category": ctx["category"],
            "topic": ctx["concept"],
            "title": "",
        })
        pending_tasks.append((idx, d, ctx))

    if skipped_count:
        log(f"⏭️  이미 정상 보유한 {skipped_count}일은 건너뛰고 부족한 {len(pending_tasks)}일만 보충합니다.")

    def _save_day(d_iso, news_data, category, topic):
        nonlocal history
        with IO_LOCK:
            archive[d_iso] = news_data
            history = [h for h in history if h.get("date") != d_iso]
            history.append({
                "date": d_iso,
                "category": category,
                "topic": topic,
                "title": news_data.get("title", ""),
            })
            write_daily_news_js(archive, today_kst)
            save_topic_history(history)

    if pending_tasks:
        log(f"⚡ 1차 병렬 생성 진행 (동시 {workers}일 · 대상 {len(pending_tasks)}일 · 2차 AI 검수 유지)")
        with ThreadPoolExecutor(max_workers=workers, thread_name_prefix="Day") as executor:
            future_map = {
                executor.submit(generate_with_context, api_key, models, ctx): (idx, d, ctx)
                for idx, d, ctx in pending_tasks
            }
            for fut in as_completed(future_map):
                idx, d, ctx = future_map[fut]
                d_iso = d.isoformat()
                try:
                    news_data, category, topic, used_model = fut.result()
                    _save_day(d_iso, news_data, category, topic)
                    created_count += 1
                    log(f"✅ ({idx}/{total_days}) {d_iso} 저장 완료 [{used_model}] — {news_data.get('title')}")
                    time.sleep(0.5)
                except Exception as e:
                    failed_items.append((idx, d, ctx))
                    log(f"⚠️ ({idx}/{total_days}) {d_iso} 1차 생성 실패: {e}")

    # 2차 안전 재시도 패스 (workers=1 순차 실행으로 429/일시 오류 복구)
    final_failed_dates = []
    if failed_items:
        log(f"🔁 2차 단독 재시도 시작 ({len(failed_items)}일 · workers=1 · 2초 간격)")
        for idx, d, ctx in sorted(failed_items, key=lambda x: x[1]):
            d_iso = d.isoformat()
            time.sleep(2.0)
            try:
                news_data, category, topic, used_model = generate_with_context(api_key, models, ctx)
                _save_day(d_iso, news_data, category, topic)
                created_count += 1
                log(f"✅ [재시도 성공] ({idx}/{total_days}) {d_iso} 저장 완료 [{used_model}] — {news_data.get('title')}")
            except Exception as e:
                final_failed_dates.append(d_iso)
                log(f"❌ [재시도 실패] ({idx}/{total_days}) {d_iso}: {e}")

    # 변경이 없더라도 v7 단일 포맷 정리 및 과거 보관 기간 정리 반영
    if archive and created_count == 0:
        write_daily_news_js(archive, today_kst)

    final_keys = sorted(archive.keys())
    final_range = f"{final_keys[0]} ~ {final_keys[-1]} ({len(final_keys)}일)" if final_keys else "없음"

    log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    log(f"🏁 배치 완료 — 신규 {created_count}일 · 건너뜀 {skipped_count}일 · 실패 {len(final_failed_dates)}일")
    log(f"📅 현재 아카이브 보유 범위: {final_range}")
    if final_failed_dates:
        log(f"   실패 날짜: {', '.join(final_failed_dates)} (다시 실행하면 빠진 날짜만 자동으로 채워집니다)")
    log(f"📁 저장 파일: {OUTPUT_PATH}")

    if auto_push:
        auto_git_push_daily_files(archive)


if __name__ == "__main__":
    main()
