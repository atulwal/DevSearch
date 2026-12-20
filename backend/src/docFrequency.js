import { preprocess } from './preprocess.js';

function computeDocFrequency() {
    
    const title = data

    const titleWords = preprocess(title);
    const bodyWords = preprocess(body);

    const result = new Set([...titleWords, ...bodyWords]);
    return result;
}
