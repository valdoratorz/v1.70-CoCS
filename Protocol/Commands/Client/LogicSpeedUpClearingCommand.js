//CoC1.70 ARMv7 native decode at VM0x75ad0
class LogicSpeedUpClearingCommand {
  static type = 514

  static decode(stream) {
    const type = 514 //commandType
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicSpeedUpClearingCommand
