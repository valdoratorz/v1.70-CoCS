const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa30dc
class BindGamecenterAccountMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14212
  }

  decode() {
    this.force = this.readByte() //force
    this.gamecenterId = this.readString() //gamecenterId
  }

  encode() {
    this.writeByte(this.force) //force
    this.writeString(this.gamecenterId) //gamecenterId
  }
}

module.exports = BindGamecenterAccountMessage
