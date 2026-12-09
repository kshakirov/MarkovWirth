import { workerData}  from 'worker_threads';
import fs from 'node:fs'
import {Buffer} from 'node:buffer';

import {WirthMarkovFSM} from "../parser/wirth_markov_fsm.js"
import {makeProducerCassette} from "../cassette/cassette.js"
import {
    CANCEL_REQUESTED,
    CASSETTE_STATE_OFFSET,
    DATA_BUFFER_CAPACITY,
    DATA_LENGTH_OFFSET,
    DATA_OFFSET_OFFSET,
    DESTROYED,
    FILENAME_CAPACITY,
    FILENAME_LENGTH_CAPACITY,
    FILENAME_LENGTH_OFFSET,
    FILENAME_OFFSET,
    INDEX_TAPE_CAPACITY,
    INDEX_TAPE_LENGTH_OFFSET,
    INDEX_TAPE_OFFSET,
    INDEX_TAPE_OFFSET_OFFSET,
    MAIN_TURN,
    READ_CHUNK_SIZE,
    WORKER_TURN,
    AUX_DATA_CAPACITY
} from './shared_layout.js';
//const auxData = new SharedArrayBuffer(AUX_DATA_CAPACITY);
//const sab = new SharedArrayBuffer(DATA_BUFFER_CAPACITY);

const sab = workerData.sab;
const auxData = workerData.auxData;

const cassette = makeProducerCassette(sab, auxData);
const filenameLength = new Uint8Array(auxData, FILENAME_LENGTH_OFFSET, FILENAME_LENGTH_CAPACITY);
const filename = new Uint8Array(auxData, FILENAME_OFFSET, FILENAME_CAPACITY);
let indexTape = new Int32Array(
    auxData,
    INDEX_TAPE_OFFSET,
    INDEX_TAPE_CAPACITY
);

const view = new Uint8Array(sab);       // один раз
const buf = Buffer.from(view.buffer, view.byteOffset, view.byteLength)

cassette.waitMainProc();
const length = filenameLength[0];
const recievedFilename = filename.subarray(0, length);


const fd = fs.openSync(recievedFilename, 'r'),
      chunk_size = READ_CHUNK_SIZE,
      bufferSize = DATA_BUFFER_CAPACITY;
const mod = (a, b) => ((a % b) + b) % b;


console.log(`Got notification from Main filename to open is ${recievedFilename}, fd is ${fd}`);
try {
    let readBytes;
    let readBytesAcc=0;
    let cancelRequested = false;
    let bufferIndex = 0,
//	itableLength = INDEX_TAPE_CAPACITY,
	itableIndex =0,
	parserState = 5;

    while ((readBytes =  fs.readSync(fd,buf,mod(readBytesAcc,bufferSize) , chunk_size )) >0){
	const liveLength = readBytesAcc + readBytes;

	[parserState,bufferIndex,indexTape, itableIndex] =  WirthMarkovFSM(buf.subarray(0, liveLength), bufferIndex,indexTape, itableIndex, parserState );
	readBytesAcc += readBytes;
	const positions = cassette.processData(readBytesAcc, chunk_size, bufferIndex, itableIndex, bufferSize);
	if (positions === null) {
	    cancelRequested = true;
	    break;
	}
	[readBytesAcc, bufferIndex, itableIndex] = positions;
	console.log(readBytesAcc);
    }
    if (!cancelRequested) {
	cassette.flush(readBytesAcc, itableIndex);
    }
}finally{
    fs.closeSync(fd);
    cassette.destroyCassette();
}
