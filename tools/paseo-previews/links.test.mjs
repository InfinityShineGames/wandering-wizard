import assert from 'node:assert/strict'
import {previewLinks} from './client/links.ts'
const ref='[보기](previews/02%20관측소/007%20전체%20구조/화면%20시안.html)'
const text='앞 '+ref+' 뒤'
assert.deepEqual(previewLinks(text),[{start:2,end:2+ref.length,label:'보기',target:'02 관측소/007 전체 구조/화면 시안.html'}])
for(const value of ['!'+ref,'`'+ref+'`','```\n'+ref+'\n```','[웹](https://example.org/previews/test.html)','[파일](index.html)','[목록](previews/README.md)','[상위](previews/%2e%2e/test.html)','[오류](previews/%xy.html)']){
  assert.deepEqual(previewLinks(value),[])
}
assert.equal(previewLinks(ref+'\n'+ref).length,2)
