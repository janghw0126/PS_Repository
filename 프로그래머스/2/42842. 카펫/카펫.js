function solution(brown, yellow) {
    
    // 갈색 격자의 수와 노란색 격자의 수를 더해
    // 반복문을 돌리면서 더한 값에서 i나눠서 나오는 수가 i보다 클 경우에 멈춰서 그걸 배열로 하면 되겠다.
    var answer = [];
    
    let result = [];
    
    const sum = brown + yellow;
    
    for(let i = 1 ; i<=sum ;i ++){
        if(Number.isInteger(sum/i) && sum/i<=i) result.push([i,sum/i]);
    }
    
    for(let i = 0 ; i<result.length ; i++){
        if((result[i][0]-2)*(result[i][1]-2)===yellow){
            return [result[i][0],result[i][1]];
        }
    }
        
    return answer;
}