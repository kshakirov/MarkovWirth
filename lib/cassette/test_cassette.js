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
    OWNED,
    BORROWED
} from '../worker/shared_layout.js'


export function makeClientCassette(sab, auxData) {

    const cassetteState  = new Int32Array(auxData, CASSETTE_STATE_OFFSET, 1);
    const dataOffset = new Int32Array(auxData, DATA_OFFSET_OFFSET, 1);
    const dataLength = new Int32Array(auxData, DATA_LENGTH_OFFSET, 1);
    const indexTapeOffset = new Int32Array(auxData, INDEX_TAPE_OFFSET_OFFSET, 1);
    const indexTapeLength = new Int32Array(auxData, INDEX_TAPE_LENGTH_OFFSET, 1);
   // const filenameLength = new Uint8Array(auxData, FILENAME_LENGTH_OFFSET, FILENAME_LENGTH_CAPACITY);
   // const filename = new Uint8Array(auxData, FILENAME_OFFSET, FILENAME_CAPACITY);
    let indexTape = new Int32Array(
	auxData,
	INDEX_TAPE_OFFSET,
	INDEX_TAPE_CAPACITY
    );

    const view = new Uint8Array(sab);       // один раз
    const buf = Buffer.from(view.buffer, view.byteOffset, view.byteLength)

    const publishCassette =function() {
	const state = Atomics.compareExchange(
	    cassetteState,
	    0,
	    WORKER_TURN,
	    MAIN_TURN
	);
	if(state === CANCEL_REQUESTED) return false;
	Atomics.notify(cassetteState, 0);
	Atomics.wait(cassetteState, 0, MAIN_TURN);
	return Atomics.load(cassetteState, 0) !== CANCEL_REQUESTED;
    }
    
    return {


	destroyCassete : function(){
	    Atomics.store(cassetteState,0,DESTROYED);
	    Atomics.notify(cassetteState);
	    console.log("Cassette destroyed");
	},
	waitMainProc: function(){
	    Atomics.wait(cassetteState, 0, MAIN_TURN);
	},
	processData: function(readBytesAcc, chunk_size,bufferIndex, itableIndex, bufferSize){
	    let bufferIsDone=false,itableIsDone=false;
	    let itableLength = INDEX_TAPE_CAPACITY;
	    if((bufferIsDone = (bufferSize - readBytesAcc < chunk_size)) || (itableIsDone = (itableLength - itableIndex < chunk_size))){
		if(bufferIsDone){
		    dataLength[0] = readBytesAcc - dataOffset[0];
		    if(itableLength - itableIndex < chunk_size){
			indexTapeLength[0] = itableIndex - indexTapeOffset[0];
			if(!publishCassette()){
			    cancelRequested = true;
			    //break; 
			}
			dataOffset[0] = 0;
			dataLength[0] = 0;
			indexTapeOffset[0] = 0;
			indexTapeLength[0] = 0;
			itableIndex=0;
			readBytesAcc = 0;
			bufferIndex = 0;

		    }else{
			indexTapeLength[0] = itableIndex - indexTapeOffset[0];
			if(publishCassette()){
			    indexTapeOffset[0] = itableIndex;
			    indexTapeLength[0] = 0;
			    dataOffset[0] = 0;
			    dataLength[0] = 0;
			    readBytesAcc = 0;
			    bufferIndex = 0;
			}else{
			    cancelRequested = true;
			    //break;
			}
		    }
		}else if(itableIsDone){
		    indexTapeLength[0] = itableIndex - indexTapeOffset[0];
		    dataLength[0] = bufferIndex - dataOffset[0];
		    if(!publishCassette()){
			cancelRequested = true;
			//break;
		    }
		    dataOffset[0]= bufferIndex;
		    dataLength[0] = 0;
		    indexTapeOffset[0] = 0;
		    indexTapeLength[0] = 0;
		    itableIndex=0;

		}
	    }
	
 	    return [readBytesAcc,bufferIndex, itableIndex];
	},
	flush: function(readBytesAcc, itableIndex){
	    console.log("Flushing ...");
	    dataLength[0] = readBytesAcc - dataOffset[0];
	    indexTapeLength[0] = itableIndex - indexTapeOffset[0];
	    publishCassette();

	}
    
}
}
export function makeCustomerCassette(sab,auxData){

	let cassetteState  = new Int32Array(auxData, CASSETTE_STATE_OFFSET, 1);
	let dataOffset = new Int32Array(auxData, DATA_OFFSET_OFFSET, 1);
	let dataLength = new Int32Array(auxData, DATA_LENGTH_OFFSET, 1);
	let indexTapeOffset = new Int32Array(auxData, INDEX_TAPE_OFFSET_OFFSET, 1);
	let indexTapeLength = new Int32Array(auxData, INDEX_TAPE_LENGTH_OFFSET, 1);

	let indexTape = new Int32Array(
	    auxData,
	    INDEX_TAPE_OFFSET,
	    INDEX_TAPE_CAPACITY
	);

	let u8 = new Uint8Array(sab);

    console.log("Making customer cassette");

	let head = [],
	unfinishedLine,
	    unfinishedCellLength=0,
	    cleanTapeEnd = 0,
	    cleanTapeStart =0,
	    cassettePushed = false,
	    ownedLine = false;

    	function pushBorrowedCassette (data){
	    cassettePushed = true; //should be mo
	    let owned = false;
	    if(ownedLine){
		owned =ownedLine;
		ownedLine  = false;
	    }
	    return [data, owned];

	}
    return {
	sendFileName: function(filename,filenameLength,fileName){ //its' ugly but for the time being
	    const fileNameBytes = Buffer.from(fileName, 'utf8');
	    Atomics.store(cassetteState,0,MAIN_TURN);
	    filename.set(fileNameBytes.subarray(0, filename.length));
	    filenameLength[0] = fileNameBytes.length & 0xff;
	    filenameLength[1] = (fileNameBytes.length >> 8) & 0xff;
	    Atomics.store(cassetteState,0,WORKER_TURN);
	    Atomics.notify(cassetteState);

	},
	waitWorker: function(){
	    Atomics.wait(cassetteState, 0, MAIN_TURN);
	},
	releaseCassette: async function(){
	    cassettePushed = false;
	    Atomics.store(cassetteState,0, WORKER_TURN);
	    Atomics.notify(cassetteState);
	},


	processData: async function(){
	for(;;) {
	    const res = Atomics.waitAsync(cassetteState, 0, WORKER_TURN);
	    if (res.async) await res.value;
	    
	    const cassette_state = Atomics.load(cassetteState, 0);
	    const tapeStart = indexTapeOffset[0];
	    const tapeEnd = tapeStart + indexTapeLength[0];
	    const dataStart = dataOffset[0];
	    const dataEnd = dataStart + dataLength[0];
	    cleanTapeEnd = tapeEnd;
	    cleanTapeStart = tapeStart;
	    
	    if(cassette_state == DESTROYED){
		return null;
		break;
	    }else if(!cassettePushed){
		if(unfinishedLine){
		    let tail = getTail(tapeStart, tapeEnd, indexTape);
		    if(tail !== null){
			let tailLine = getLineTailBytes(tail,u8);
			const additionalCasseteList = normalizeAdditionalCassete(head, tail, unfinishedCellLength);
			const merged = new Int32Array(additionalCasseteList);
			merged.set(additionalCasseteList, 0);

			ownedLine ={
				tape: merged,
				data: Buffer.from(Buffer.concat([unfinishedLine, tailLine])),
				type: OWNED
			};

			head = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, indexTape);
			[unfinishedLine, unfinishedCellLength] = getUnfinishedLineHeadBytes(
			    head,
			    u8,
			    dataOffset[0] + dataLength[0]
			);
			if(head.length > 0){
			    cleanTapeEnd = tapeEnd - head.length;
			}
			cleanTapeStart = tapeStart + tail.length + 1;

		    }else {
			let head_i = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, indexTape);
			let [unfinishedLine_i] = getUnfinishedLineHeadBytes(
			    head_i,
			    u8,
			    dataOffset[0] + dataLength[0]
			);
			unfinishedLine = Buffer.concat([unfinishedLine, unfinishedLine_i]);
			if(head_i.length > 0){
			    cleanTapeEnd = tapeEnd - head_i.length;
			}
			head = head.concat(head_i);
		    }
		}else{
		    head = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, indexTape);
		    [unfinishedLine, unfinishedCellLength] = getUnfinishedLineHeadBytes(
			head,
			u8,
			dataOffset[0] + dataLength[0]
		    );
		    if(head.length > 0){
			cleanTapeEnd = tapeEnd - head.length;
		    }
		}
		return pushBorrowedCassette( {
		    tape: indexTape.subarray(cleanTapeStart, cleanTapeEnd),
		    data: u8, dataStart, dataEnd,
		    type: BORROWED
		});
		break;
		
	    }else{
		const res = Atomics.waitAsync(cassetteState, 0, MAIN_TURN);
		if (res.async) await res.value;
		continue;
	    }
	}

	},
    

	destroy: function(error, callback){
	if(Atomics.load(cassetteState, 0) !== DESTROYED){
	    Atomics.store(cassetteState,0, CANCEL_REQUESTED);
	    Atomics.notify(cassetteState, 0);
	    if(Atomics.load(cassetteState, 0) !== DESTROYED){
		const finalRes = Atomics.waitAsync(cassetteState, 0 , CANCEL_REQUESTED);
		if(finalRes.async){
		    finalRes.value.then((res)=>{
			callback(error);
		    });
		}else{
		    callback(error)
		}
	    }else{
		callback(error)
	    }
	    
	}else{
	    callback(error)
	}


	
    }

	
    }

    
    
}


function getFullLinesAndUnfinishedHead(indexTapeOffset, indexTapeLength, indexTape){
    let lastIndex = indexTapeOffset -1 ;
    //here we should solve the issue of allocations we may reuse a buffer allocated advance for the moment a list
    let head = [];


    for (let i = indexTapeOffset; i< indexTapeLength; i++){
	if(indexTape[i]== -1){
	    lastIndex = i;
	}
    }
    if (lastIndex < indexTapeLength - 1){
	for (let i = lastIndex +1  ; i < indexTapeLength; i++){
	    head.push(indexTape[i]);
	}
    };
    return head;
}
function getUnfinishedLineHeadBytes(head, buffer, liveDataEnd){
    let lineHead;
    let head_last = head[head.length -1];
    if (head.length > 0){
	if(head.length > 1){
	    lineHead = buffer.slice(head[0], liveDataEnd);
	    return [lineHead, liveDataEnd - head_last - 1];
	}
    }
    return [lineHead, undefined];
}

function getTail(indexTapeOffset, indexTapeLength, indexTape){
    let tail = [];
    for (let i = indexTapeOffset; i< indexTapeLength; i++){
	if(indexTape[i]== -1){
	    return tail;
	}else{
	    tail.push(indexTape[i]);
	}
    }
    return null;
}

function getLineTailBytes(tail,buffer){
    if (tail.length > 1){
	return buffer.slice(tail[0],tail[tail.length -1]);
    }
    return buffer.subarray(0, 0);
}


function normalizeAdditionalCassete(head,tail, unfinishedCellLength){
    let head_last = head[head.length - 1];
    if(unfinishedCellLength > 0){
	if(head_last < tail[0]){
	    return normalize(Array.prototype.concat(head,tail));
	}else{
	    if(tail[0]==0){
		const tape = Array.prototype.concat(head, tail);
		tape[head.length + 1] += unfinishedCellLength;
		return normalize(tape);
	    }else if(head_last && tail[0]){
		throw "Cant be this way";
	    }else{
		return normalize(Array.prototype.concat(head,tail));
	    }
	}
    }else{
	return normalize(Array.prototype.concat(head,tail));
    }
    function normalize(tape){
	let length = tape.length;
	let new_tape= [];
	let prev_diff = 0;
	let i = 0
	while (i < length / 2) {
	    const diff = tape[i*2 + 1] + prev_diff - tape[i*2] ;
	    new_tape.push(prev_diff);
	    new_tape.push(diff);
	    prev_diff = diff + 1;
	    i += 1;
	}
	new_tape.push(-1);
	return new_tape;
    }
}
