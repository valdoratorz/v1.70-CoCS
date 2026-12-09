//CoC1.70 ARMv7 native decode at VM0x75330
class LogicMoveBuildingCommand {
  static type = 501

  static decode(stream) {
    const type = 501 //commandType
    const x = stream.readInt() //x
    const y = stream.readInt() //y
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, x, y, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.x) //x
    stream.writeInt(command.y) //y
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicMoveBuildingCommand
