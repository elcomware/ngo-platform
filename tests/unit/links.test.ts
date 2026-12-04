import {describe,it,expect} from 'vitest'
import {isSafeHref,safeHref} from '../../src/platform/links'
describe('editor-controlled navigation',()=>{
 it.each(['/programmes','/stories?a=1#section','#content','https://example.org/path','mailto:hello@example.org','tel:+15065550100'])('allows intended link %s',value=>expect(isSafeHref(value)).toBe(true))
 it.each(['javascript:alert(1)','data:text/html,x','//evil.test','/\\evil.test','https://user:pass@example.org','https://example.org/%0aheader','jav\tascript:alert(1)','file:///etc/passwd',''])('rejects unsafe link %s',value=>{expect(isSafeHref(value)).toBe(false);expect(safeHref(value,'/contact')).toBe('/contact')})
})
