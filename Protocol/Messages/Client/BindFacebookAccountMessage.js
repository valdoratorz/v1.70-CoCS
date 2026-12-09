const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa1318
class BindFacebookAccountMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14201
  }

  decode() {
    this.nativeFlag = this.readByte() //nativeFlag
    this.facebookId = this.readString() //facebookId
    this.accessToken = this.readString() //accessToken
  }

  encode() {
    this.writeByte(this.nativeFlag) //nativeFlag
    this.writeString(this.facebookId) //facebookId
    this.writeString(this.accessToken) //accessToken
  }
}

module.exports = BindFacebookAccountMessage
