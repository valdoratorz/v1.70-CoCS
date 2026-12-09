//CoC1.70 ARMv7 native decode at VM0x73f78
class LogicClearObstacleCommand {
  static type = 507

  static decode(stream) {
    const type = 507 //commandType
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicClearObstacleCommand
