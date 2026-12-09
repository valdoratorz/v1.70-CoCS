const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9c51c; version1 adds a fourth string
class LoginFailedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20103
    this.client = client
    this.version = fields.version ?? 0
    this.errorCode = fields.errorCode ?? 0
    this.resourceFingerprintData = fields.resourceFingerprintData ?? null
    this.redirectDomain = fields.redirectDomain ?? null
    this.contentUrl = fields.contentUrl ?? null
    this.updateUrl = fields.updateUrl ?? null
  }

  encode() {
    this.writeInt(this.errorCode) //errorCode
    this.writeString(this.resourceFingerprintData) //resourceFingerprintData
    this.writeString(this.redirectDomain) //redirectDomain
    this.writeString(this.contentUrl) //contentUrl
    if (this.version >= 1) this.writeString(this.updateUrl) //updateUrl
  }

  decode() {
    this.errorCode = this.readInt() //errorCode
    this.resourceFingerprintData = this.readString() //resourceFingerprintData
    this.redirectDomain = this.readString() //redirectDomain
    this.contentUrl = this.readString() //contentUrl
    if (this.version >= 1) this.updateUrl = this.readString() //updateUrl
  }
}

module.exports = LoginFailedMessage
