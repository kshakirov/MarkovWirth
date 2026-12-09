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
	    this.cassettePushed = false;
	    Atomics.store(this.cassetteState,0, WORKER_TURN);
	    Atomics.notify(this.cassetteState);
	},

	pushBorrowedCassette: function(data){
	    this.cassettePushed = true; //should be mo
	    if(this.ownedLine){
		this.push(this.ownedLine);
		this.ownedLine  = false;
	    }
	    this.push(data);

	},
	processData: async function(n){
	for(;;) {
	    const res = Atomics.waitAsync(this.cassetteState, 0, WORKER_TURN);
	    if (res.async) await res.value;
	    
	    const cassette_state = Atomics.load(this.cassetteState, 0);
	    const tapeStart = this.indexTapeOffset[0];
	    const tapeEnd = tapeStart + this.indexTapeLength[0];
	    const dataStart = this.dataOffset[0];
	    const dataEnd = dataStart + this.dataLength[0];
	    this.cleanTapeEnd = tapeEnd;
	    this.cleanTapeStart = tapeStart;
	    
	    if(cassette_state == DESTROYED){
		this.push(null);
		break;
	    }else if(!this.cassettePushed){
		if(this.unfinishedLine){
		    let tail = getTail(tapeStart, tapeEnd, this.indexTape);
		    if(tail !== null){
			let tailLine = getLineTailBytes(tail,this.u8);
			const additionalCasseteList = normalizeAdditionalCassete(this.head, tail, this.unfinishedCellLength);
			const merged = new Int32Array(additionalCasseteList);
			merged.set(additionalCasseteList, 0);

			this.ownedLine ={
				tape: merged,
				data: Buffer.from(Buffer.concat([this.unfinishedLine, tailLine])),
				type: OWNED
			};

			this.head = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, this.indexTape);
			[this.unfinishedLine, this.unfinishedCellLength] = getUnfinishedLineHeadBytes(
			    this.head,
			    this.u8,
			    this.dataOffset[0] + this.dataLength[0]
			);
			if(this.head.length > 0){
			    this.cleanTapeEnd = tapeEnd - this.head.length;
			}
			this.cleanTapeStart = tapeStart + tail.length + 1;

		    }else {
			let head_i = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, this.indexTape);
			let [unfinishedLine_i] = getUnfinishedLineHeadBytes(
			    head_i,
			    this.u8,
			    this.dataOffset[0] + this.dataLength[0]
			);
			this.unfinishedLine = Buffer.concat([this.unfinishedLine, unfinishedLine_i]);
			if(head_i.length > 0){
			    this.cleanTapeEnd = tapeEnd - head_i.length;
			}
			this.head = this.head.concat(head_i);
		    }
		}else{
		    this.head = getFullLinesAndUnfinishedHead(tapeStart, tapeEnd, this.indexTape);
		    [this.unfinishedLine, this.unfinishedCellLength] = getUnfinishedLineHeadBytes(
			this.head,
			this.u8,
			this.dataOffset[0] + this.dataLength[0]
		    );
		    if(this.head.length > 0){
			this.cleanTapeEnd = tapeEnd - this.head.length;
		    }
		}
		this.pushBorrowedCassette( {
		    tape: this.indexTape.subarray(this.cleanTapeStart, this.cleanTapeEnd),
		    data: this.u8, dataStart, dataEnd,
		    type: BORROWED
		});
		break;
		
	    }else{
		const res = Atomics.waitAsync(this.cassetteState, 0, MAIN_TURN);
		if (res.async) await res.value;
		continue;
	    }
	}

	},
    

	destroy: function(error, callback){
	if(Atomics.load(this.cassetteState, 0) !== DESTROYED){
	    Atomics.store(this.cassetteState,0, CANCEL_REQUESTED);
	    Atomics.notify(this.cassetteState, 0);
	    if(Atomics.load(this.cassetteState, 0) !== DESTROYED){
		const finalRes = Atomics.waitAsync(this.cassetteState, 0 , CANCEL_REQUESTED);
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
