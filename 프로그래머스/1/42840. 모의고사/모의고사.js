function solution(answers) {
  // 3명의 수포자가 찍는 방식의 패턴을 배열로 저장하기
  // answers를 순서대로 계속 반복하면서 3명이 찍는 방식의 패턴의 길이 % 해당 인덱스 번호와 answers를 비교하면서 정답의 갯수를 번호 : 갯수로 객체로 저장한 후에 객체의 값 별로 정렬하기!!

  let matchCount = { 1: 0, 2: 0, 3: 0 };

  const mathGiver = [
    [1, 2, 3, 4, 5],
    [2, 1, 2, 3, 2, 4, 2, 5],
    [3, 3, 1, 1, 2, 2, 4, 4, 5, 5],
  ];
  
  for (let i = 0; i < answers.length; i++) {
    // 1번 수포자인 경우
    if (answers[i] === mathGiver[0][i % mathGiver[0].length]) {
      matchCount["1"] += 1;
    }
  }

  for (let i = 0; i < answers.length; i++) {
    // 2번 수포자인 경우
    if (answers[i] === mathGiver[1][i % mathGiver[1].length]) {
      matchCount["2"] += 1;
    }
  }

  for (let i = 0; i < answers.length; i++) {
    // 3번 수포자인 경우
    if (answers[i] === mathGiver[2][i % mathGiver[2].length]) {
      matchCount["3"] += 1;
    }
  }
  
  const scores = Object.values(matchCount);
  const max = Math.max(...scores);
  
    let result = [];
    
  for(let i = 0 ; i<scores.length; i++){
      if(scores[i] === max){
          result.push(i+1);
      }
  }
    
  return result;
}
