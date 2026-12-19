import {el,t} from './dom.js';

export function hostDesk({host,name,saveProfile,toggle}) {
  const editor=el('details',{class:'host-editor'});
  const fields=[
    ['display_name','பெயர்','Display name',60],
    ['languages','பேசும் மொழிகள்','Languages',80],
    ['introduction','என்னைப் பற்றி','What I can show visitors',240]
  ];
  const form=el('form',{class:'host-fields'});
  const preview=el('div',{class:'host-preview'});
  const render=()=>{
    const values=Object.fromEntries(new FormData(form));
    preview.replaceChildren(el('strong',{},values.display_name||name),el('small',{},values.languages),el('p',{},values.introduction));
  };
  for (const [key,ta,en,maxlength] of fields) {
    const input=el(key==='introduction'?'textarea':'input',{name:key,maxlength,autocomplete:'off'});
    input.value=host[key];
    form.append(el('label',{class:'field'},el('span',{lang:'ta'},ta),el('small',{lang:'en'},en),input));
  }
  const submit=el('button',{type:'submit',class:'btn'},t('சேமி · Save profile','சேமி'));
  form.append(el('p',{class:'note'},t('Families see these details when M2P Nexus sends the reviewed response. Leave out phone numbers and addresses.',
    'M2P Nexus பதில் அனுப்பும்போது அந்தக் குடும்பத்திற்கு இந்த விவரங்கள் தெரியும். தொலைபேசி எண், முகவரி வேண்டாம்.')),preview,submit);
  form.oninput=render;
  form.onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
    saveProfile(submit,values);
  };
  render();
  editor.append(el('summary',{},t('என் விவரம் · Edit my profile','என் விவரம்')),form);
  const heading=el('div',{class:'host-heading'});
  function update(row) {
    heading.replaceChildren(el('div',{},el('small',{lang:'ta'},'ஊர் நண்பர் · '+name),
      el('h3',{},row.display_name||t('My host desk','என் பணிப்பக்கம்'))));
    if (row.approved) heading.append(toggle(row));
    if (!editor.open) {
      for (const [key] of fields) form.elements[key].value=row[key];
      render();
    }
  }
  update(host);
  return {editor,heading,update};
}
