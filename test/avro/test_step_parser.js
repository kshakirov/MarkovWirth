import {Buffer} from 'node:buffer'
import { parse } from 'node:path';

console.log("Testing varint parser");

const INT =0;
      

function parseVarint(stream, offset){
    console.log(stream);
    let value = 0;
    const maxLength = 5;
    for (let b = offset; b < stream.length; b++ ){
	if(b > maxLength){
	    return  [false, "int error", b]
	}else{

	    value += stream[b] << (b *8);
	    //zigaz to be added 
	    if(stream[b]<  128){
		return [true, value, b]
	    }
	}
    }
    
}



let result = parseVarint(Buffer.from([0b01010100]),0);
console.log(result);
result = parseVarint(Buffer.from([0b11010111, 0b00000100]),0);
console.log(result);
result = parseVarint(Buffer.from([0b11000000, 0b10011010, 0b00001100]),0);
console.log(result);

const schemerAray  = [INT, INT, INT];

function avroSchemeParser(schemeArray, stream){
    let counter = 0;
    for (let i =0; i++; i < stream.length){
	for (let atom of schemeArray){
	    switch(atom){
	    case INT:{
		parseVarint(stream, i);
	    }
	    default:{
	    }
	    }
	}
    }
    
    
}
