const sqlite3 = require('sqlite3').verbose()
const { table } = require('console')
const fs = require('fs')
const path = require('path')
const create = require('prompt-sync')

const jsonDir = './JSON'

const dbFile = './database.db'

const files = fs.readdirSync(jsonDir)
const filesJSON = files.filter((file) => file.endsWith('.json'))

const dataJSON = filesJSON.map((file) => {
    const fileName = path.basename(file, '.json')
    const filePath = path.join(jsonDir, file)
    const fileText = fs.readFileSync(filePath)
    const fileData = JSON.parse(fileText, 'utf-8')
    return {name: fileName, data: fileData}
})

const db = new sqlite3.Database(dbFile)

dataJSON.forEach( fileData => {
    createTable(fileData.name, fileData.data)
})

function createTable(tableName, dataArray) {
    const dataObject = dataArray[0]
    const keys = Object.keys( dataObject )
    const values = Object.values ( dataObject )
    const columns = []
    const placeholder = []
    values.forEach( (value, index) => {
        placeholder.push('?')
        const columnData = typeof value === 'number'
            ? `${keys[index]} INTEGER`
            : `${keys[index]} TEXT`
        columns.push(columnData)
    })

const createTableSQL = `CREATE TABLE IF NOT EXISTS ${tableName} (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ${ columns.join(', ')});
`
db.run(createTableSQL)

db.serialize( () => {
    const insertSQL = `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholder.join(', ')});`
    const inserData = db.prepare( insertSQL )

    dataArray.forEach( dataObject => {
        let values = Object.values( dataObject )
        values = values.map( value => {
            if ( Array.isArray(value) ) return JSON.stringify(value)
            return value
        })
        inserData.run( values )
    })

    inserData.finalize()
})
}

db.close()