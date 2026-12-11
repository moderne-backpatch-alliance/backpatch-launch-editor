const assert = require('node:assert/strict')
const path = require('node:path')
const { describe, test, mock, beforeEach, afterEach } = require('node:test')

const launchEditor = require('./index.js')

const UNC_ERROR = 'UNC paths are not supported on Windows to avoid security issues.'

// index.test.js only reaches the UNC guard on a Windows host; this runs the
// guard on any host by presenting the process as win32 with win32 path rules.
describe('launchEditor UNC path guard with win32 simulated', () => {
  const platform = Object.getOwnPropertyDescriptor(process, 'platform')

  beforeEach(() => {
    Object.defineProperty(process, 'platform', { ...platform, value: 'win32' })
    mock.method(path, 'resolve', path.win32.resolve)
  })

  afterEach(() => {
    mock.restoreAll()
    Object.defineProperty(process, 'platform', platform)
  })

  test('rejects UNC paths via the error callback', () => {
    const onError = mock.fn()

    launchEditor('\\\\server\\share\\file.js', 'vim', onError)

    assert.equal(onError.mock.callCount(), 1)
    const [fileName, message] = onError.mock.calls[0].arguments
    assert.equal(fileName, '\\\\server\\share\\file.js')
    assert.ok(message.includes(UNC_ERROR))
  })

  test('strips the position suffix before reporting the rejected UNC path', () => {
    const onError = mock.fn()

    launchEditor('\\\\server\\share\\file.js:10:5', 'vim', onError)

    assert.equal(onError.mock.callCount(), 1)
    assert.equal(onError.mock.calls[0].arguments[0], '\\\\server\\share\\file.js')
  })

  test('does not treat a normal absolute Windows path as UNC', () => {
    const onError = mock.fn()

    launchEditor('C:\\Users\\me\\does-not-exist-xyz.js', 'vim', onError)

    assert.equal(onError.mock.callCount(), 0)
  })
})
