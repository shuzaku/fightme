<!-- @format -->
<template>
    <div class="quill-editor">
        <div ref="editor"></div>
    </div>
</template>

<script>
import Quill from 'quill';

const DEFAULT_OPTIONS = {
    theme: 'snow',
    placeholder: 'Insert text here ...',
    modules: {
        toolbar: [
            ['bold', 'italic', 'underline', 'strike'],
            ['blockquote', 'code-block'],
            [{ header: 1 }, { header: 2 }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ script: 'sub' }, { script: 'super' }],
            [{ indent: '-1' }, { indent: '+1' }],
            [{ direction: 'rtl' }],
            [{ size: ['small', false, 'large', 'huge'] }],
            [{ header: [1, 2, 3, 4, 5, 6, false] }],
            [{ color: [] }, { background: [] }],
            [{ font: [] }],
            [{ align: [] }],
            ['clean'],
            ['link', 'image', 'video'],
        ],
    },
};

export default {
    name: 'RichTextEditor',

    props: {
        modelValue: {
            type: String,
            default: '',
        },
        options: {
            type: Object,
            default: () => ({}),
        },
    },

    emits: ['update:modelValue'],

    watch: {
        modelValue(html) {
            // What was just typed comes straight back; setting it would move the cursor.
            if ((html || '') !== this.currentHtml) this.setHtml(html);
        },
    },

    mounted() {
        // Kept out of data(): Quill breaks when Vue makes it reactive.
        this.quill = new Quill(this.$refs.editor, { ...DEFAULT_OPTIONS, ...this.options });
        this.currentHtml = this.modelValue || '';
        // Filling the editor takes focus unless it is disabled meanwhile.
        this.quill.enable(false);
        if (this.modelValue) this.setHtml(this.modelValue);
        this.quill.enable(true);

        this.quill.on('text-change', () => {
            const html = this.quill.root.innerHTML;
            this.currentHtml = html === '<p><br></p>' ? '' : html;
            this.$emit('update:modelValue', this.currentHtml);
        });
    },

    methods: {
        setHtml(html) {
            this.currentHtml = html || '';
            if (html) {
                this.quill.clipboard.dangerouslyPasteHTML(html);
            } else {
                this.quill.setText('');
            }
        },
    },
};
</script>
