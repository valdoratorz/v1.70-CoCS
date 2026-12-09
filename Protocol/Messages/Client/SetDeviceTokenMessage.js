const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9cd9c
class SetDeviceTokenMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10113
  }

  decode() {
    this.deviceToken = this.readBytes() //deviceToken
    if (this.offset !== this.buffer.length) throw new Error('Unexpected device token payload')
  }

  encode() {
    this.writeBytes(this.deviceToken) //deviceToken
  }
}

module.exports = SetDeviceTokenMessage
