const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9be2c
class AppleBillingRequestMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10150
  }

  decode() {
    this.nativeString0 = this.readString() //nativeString0
    this.nativeString1 = this.readString() //nativeString1
    this.receipt = this.readBytes() //receipt
  }

  encode() {
    this.writeString(this.nativeString0) //nativeString0
    this.writeString(this.nativeString1) //nativeString1
    this.writeBytes(this.receipt) //receipt
  }
}

module.exports = AppleBillingRequestMessage
