const fs = require('node:fs')
const path = require('node:path')

class CommandFactory {
  constructor(direction = 'Client') {
    if (!['Client', 'Server'].includes(direction)) throw new Error('Invalid command direction')
    this.commands = new Map()
    const directory = path.join(__dirname, 'Commands', direction)
    for (const file of fs.readdirSync(directory)) {
      if (!file.endsWith('.js')) continue
      const Command = require(path.join(directory, file))
      if (!Number.isInteger(Command.type) || Command.type <= 0 || Command.type > 0x7fffffff)
        throw new Error(`Invalid command ID in ${file}`)
      if (typeof Command.encode !== 'function' || typeof Command.decode !== 'function')
        throw new Error(`Missing command codec in ${file}`)
      if (this.commands.has(Command.type)) throw new Error(`Duplicate command ${Command.type}`)
      this.commands.set(Command.type, Command)
    }
  }

  decode(stream, depth = 0) {
    if (depth > 8) throw new Error('Nested command depth exceeded')
    const type = stream.readInt() //commandType
    const Command = this.commands.get(type)
    if (!Command) throw new Error(`Unsupported home command ${type}`)
    return Command.decode(stream, this, depth)
  }

  encode(stream, command, depth = 0) {
    if (depth > 8) throw new Error('Nested command depth exceeded')
    const Command = this.commands.get(command.type)
    if (!Command) throw new Error(`Unsupported home command ${command.type}`)
    stream.writeInt(command.type) //commandType
    Command.encode(stream, command, this, depth)
  }
}

module.exports = CommandFactory
