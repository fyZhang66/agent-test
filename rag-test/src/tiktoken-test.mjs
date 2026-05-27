import {getEncoding, getEncodingNameForModel} from "js-tiktoken";

const modelName = "gpt-4";
const encodingName = getEncodingNameForModel(modelName);
console.log(`Encoding for model ${modelName}: ${encodingName}`);
//Encoding for model gpt-4: cl100k_base
//calculate tokens using this encoding
const enc = getEncoding("cl100k_base");
console.log('apple', enc.encode("apple").length);
console.log("pineapple", enc.encode("pineapple").length);
console.log("苹果", enc.encode("苹果").length);
console.log("Fangyuan Zhang", enc.encode("Fangyuan Zhang").length);