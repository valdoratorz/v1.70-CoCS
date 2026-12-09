const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa8e9c
class VisitHomeMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14113
  }

  decode() {
    this.homeHighId = this.readInt() //homeHighId
    this.homeLowId = this.readInt() //homeLowId
  }

  encode() {
    this.writeInt(this.homeHighId) //homeHighId
    this.writeInt(this.homeLowId) //homeLowId
  }
}

module.exports = VisitHomeMessage
