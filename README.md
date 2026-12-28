# 토끼 신사의 야근 탈출
횡스크롤 액션 플랫포머. 빌드 없는 정적 사이트입니다.

## 설계
- 목표: 서류 뭉치 적을 뚫고 끝의 보스를 쓰러뜨려 퇴근
- 액션: 2단 점프, 밟기, 돌진(무적+공격), 빨간 파동 스킬(피해 2)
- 모습: 평소 `assets/normal.png`, 돌진·스킬 중 `assets/skill.png`
- 체력 3, 낙사 시 마지막 발판 근처에서 부활
- 레벨 수정: `game.js`의 `LEVEL`, `SPAWN`

## 로컬 실행
`npx serve .`

## 배포
GitHub에 올린 뒤 Vercel에서 저장소 Import → Framework Preset `Other`, 빌드 명령 없이 Deploy.
