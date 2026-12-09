const PiranhaMessage = require('../../PiranhaMessage')

class GoHomeMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14101
  }
}

module.exports = GoHomeMessage
